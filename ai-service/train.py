"""Fine-tune the PlantVillage classifier using the publisher's image archive and split lists.

This intentionally downloads data files only; it does not execute a remote dataset builder.
Run from ai-service with: python train.py --epochs 1
"""
from __future__ import annotations

import argparse
import json
import logging
import os
import shutil
import zipfile
from pathlib import Path, PurePosixPath
from typing import Any

import torch
from huggingface_hub import hf_hub_download
from PIL import Image, ImageFile
from torch.utils.data import DataLoader, Dataset
from transformers import AutoConfig, AutoImageProcessor, AutoModelForImageClassification

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("agrivision.train")
ImageFile.LOAD_TRUNCATED_IMAGES = False


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dataset", default="mohanty/PlantVillage")
    parser.add_argument("--dataset-revision", default="main")
    parser.add_argument("--base-model", default="neghani/plantvillage-mobilenetv2")
    parser.add_argument("--base-revision", default="v1.0")
    parser.add_argument("--output-dir", default="models/plantvillage-finetuned")
    parser.add_argument("--data-dir", default=str(Path.home() / ".cache" / "huggingface" / "agrivision" / "plantvillage"))
    parser.add_argument("--epochs", type=int, default=1)
    parser.add_argument("--batch-size", type=int, default=16)
    parser.add_argument("--learning-rate", type=float, default=2e-5)
    parser.add_argument("--max-train-samples", type=int, default=0, help="Optional quick-run limit; 0 uses the full train split.")
    parser.add_argument("--max-eval-samples", type=int, default=0, help="Optional quick-run limit; 0 uses the full test split.")
    parser.add_argument("--num-workers", type=int, default=0)
    return parser.parse_args()


def download_and_extract(dataset: str, revision: str, data_dir: Path) -> tuple[Path, Path, Path]:
    data_dir.mkdir(parents=True, exist_ok=True)
    hub_cache = data_dir / "hub-cache"
    archive = hf_hub_download(dataset, "data.zip", repo_type="dataset", revision=revision, cache_dir=hub_cache)
    train_manifest = hf_hub_download(dataset, "splits/color_train.txt", repo_type="dataset", revision=revision, cache_dir=hub_cache)
    test_manifest = hf_hub_download(dataset, "splits/color_test.txt", repo_type="dataset", revision=revision, cache_dir=hub_cache)
    color_root = data_dir / "raw" / "color"
    if not color_root.exists():
        logger.info("Extracting only raw/color images from %s", archive)
        root = data_dir.resolve()
        with zipfile.ZipFile(archive) as bundle:
            for item in bundle.infolist():
                member = PurePosixPath(item.filename)
                if not item.filename.startswith("raw/color/") or ".." in member.parts:
                    continue
                target = (data_dir / Path(*member.parts)).resolve()
                target.relative_to(root)
                if item.is_dir():
                    target.mkdir(parents=True, exist_ok=True)
                    continue
                target.parent.mkdir(parents=True, exist_ok=True)
                with bundle.open(item) as source, target.open("wb") as destination:
                    shutil.copyfileobj(source, destination)
    return color_root, Path(train_manifest), Path(test_manifest)


class PlantVillageSplit(Dataset):
    def __init__(self, root: Path, manifest: Path, label2id: dict[str, int], limit: int = 0):
        rows = [line.strip() for line in manifest.read_text(encoding="utf-8").splitlines() if line.strip()]
        if limit > 0:
            rows = rows[:limit]
        self.samples: list[tuple[Path, int]] = []
        for relative in rows:
            parts = PurePosixPath(relative).parts
            if len(parts) < 4 or parts[:2] != ("raw", "color"):
                raise ValueError(f"Unexpected PlantVillage split path: {relative}")
            class_name = parts[2]
            if class_name not in label2id:
                raise ValueError(f"Dataset class missing from model labels: {class_name}")
            path = root.joinpath(*parts[2:])
            if not path.is_file():
                raise FileNotFoundError(path)
            self.samples.append((path, label2id[class_name]))

    def __len__(self) -> int:
        return len(self.samples)

    def __getitem__(self, index: int) -> dict[str, Any]:
        path, label = self.samples[index]
        with Image.open(path) as image:
            return {"image": image.convert("RGB"), "label": label}


class ImageCollator:
    def __init__(self, processor: Any):
        self.processor = processor

    def __call__(self, rows: list[dict[str, Any]]) -> dict[str, torch.Tensor]:
        batch = self.processor(images=[row["image"] for row in rows], return_tensors="pt")
        batch["labels"] = torch.tensor([row["label"] for row in rows], dtype=torch.long)
        return batch


def main() -> None:
    args = parse_args()
    if args.epochs < 1 or args.batch_size < 1:
        raise SystemExit("--epochs and --batch-size must be positive")

    label_names = AutoConfig.from_pretrained(args.base_model, revision=args.base_revision, local_files_only=True).id2label
    id2label = {int(index): label for index, label in label_names.items()}
    label2id = {label: index for index, label in id2label.items()}
    color_root, train_manifest, test_manifest = download_and_extract(args.dataset, args.dataset_revision, Path(args.data_dir))
    train = PlantVillageSplit(color_root, train_manifest, label2id, args.max_train_samples)
    test = PlantVillageSplit(color_root, test_manifest, label2id, args.max_eval_samples)
    if not len(train) or not len(test):
        raise ValueError("PlantVillage train and test splits must both contain images")
    logger.info("Train rows: %d, test rows: %d, classes: %d", len(train), len(test), len(id2label))

    processor = AutoImageProcessor.from_pretrained(args.base_model, revision=args.base_revision, local_files_only=True)
    model = AutoModelForImageClassification.from_pretrained(args.base_model, revision=args.base_revision, local_files_only=True)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    model.to(device)
    logger.info("Training on %s", device)

    collate = ImageCollator(processor)
    train_loader = DataLoader(train, batch_size=args.batch_size, shuffle=True, collate_fn=collate, num_workers=args.num_workers)
    eval_loader = DataLoader(test, batch_size=args.batch_size, shuffle=False, collate_fn=collate, num_workers=args.num_workers)
    optimizer = torch.optim.AdamW(model.parameters(), lr=args.learning_rate)
    use_amp = device.type == "cuda"
    scaler = torch.amp.GradScaler("cuda", enabled=use_amp)
    total_steps = len(train_loader) * args.epochs
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=max(total_steps, 1))

    output = Path(args.output_dir)
    output.mkdir(parents=True, exist_ok=True)
    best_accuracy = -1.0
    for epoch in range(args.epochs):
        model.train()
        loss_total = 0.0
        for step, batch in enumerate(train_loader, start=1):
            batch = {key: value.to(device) for key, value in batch.items()}
            optimizer.zero_grad(set_to_none=True)
            with torch.autocast(device_type=device.type, enabled=use_amp):
                result = model(**batch)
            scaler.scale(result.loss).backward()
            scaler.step(optimizer)
            scaler.update()
            scheduler.step()
            loss_total += result.loss.item()
            if step % 100 == 0 or step == len(train_loader):
                logger.info("Epoch %d/%d step %d/%d loss %.4f", epoch + 1, args.epochs, step, len(train_loader), result.loss.item())

        model.eval()
        correct = seen = 0
        with torch.inference_mode():
            for batch in eval_loader:
                batch = {key: value.to(device) for key, value in batch.items()}
                labels = batch.pop("labels")
                with torch.autocast(device_type=device.type, enabled=use_amp):
                    logits = model(**batch).logits
                correct += (logits.argmax(dim=-1) == labels).sum().item()
                seen += labels.numel()
        accuracy = correct / max(seen, 1)
        logger.info("Epoch %d complete: mean_train_loss=%.4f test_accuracy=%.4f (%d/%d)", epoch + 1, loss_total / max(len(train_loader), 1), accuracy, correct, seen)
        if accuracy > best_accuracy:
            best_accuracy = accuracy
            model.save_pretrained(output, safe_serialization=True)
            processor.save_pretrained(output)
            with (output / "training_metrics.json").open("w", encoding="utf-8") as metrics_file:
                json.dump({"dataset": args.dataset, "dataset_revision": args.dataset_revision, "split": "color", "train_rows": len(train), "test_rows": len(test), "epochs_completed": epoch + 1, "test_accuracy": accuracy, "base_model": args.base_model, "base_revision": args.base_revision}, metrics_file, indent=2)
            (output / "README.md").write_text(
                "# AgriVision PlantVillage fine-tune\n\n"
                f"Fine-tuned from `{args.base_model}@{args.base_revision}` on `{args.dataset}`.\n\n"
                "Dataset citation: Mohanty, Hughes, and Salathé (2016), *Using Deep Learning for Image-Based Plant Disease Detection*, "
                "Frontiers in Plant Science 7:1419, https://doi.org/10.3389/fpls.2016.01419.\n\n"
                "The PlantVillage dataset is distributed under CC BY-SA 3.0. This model is a ShareAlike derivative; retain attribution and "
                "the same license when redistributing it. The evaluation is an in-dataset test split and does not establish accuracy on field photos.\n",
                encoding="utf-8",
            )
            logger.info("Saved best model to %s", output.resolve())


if __name__ == "__main__":
    main()
