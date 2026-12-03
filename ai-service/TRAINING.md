# PlantVillage fine-tuning

The training script uses the publisher's `data.zip` and color train/test manifests as data files. It does not execute the dataset repository's Python builder.

From `ai-service`, install the service requirements and run one full epoch:

```powershell
python -m pip install -r requirements.txt
python train.py --epochs 1 --batch-size 8
```

The publisher archive and extracted color images are cached under the user's Hugging Face cache by default. The output model and its evaluation summary are written to `models/plantvillage-finetuned/`. Use `--max-train-samples` and `--max-eval-samples` only for short development runs; those metrics are not full-split results.

The FastAPI service continues to use its configured `HF_MODEL_ID` (the existing PlantVillage checkpoint by default). To select the fine-tuned model for a separate evaluation run, set `HF_MODEL_ID` to the absolute path of `models/plantvillage-finetuned` before starting Uvicorn. The first trained checkpoint is retained as an experiment and is not selected automatically.

The source dataset is CC BY-SA 3.0. The generated model README includes the dataset citation and ShareAlike note. Test-split accuracy does not establish performance on field images.
