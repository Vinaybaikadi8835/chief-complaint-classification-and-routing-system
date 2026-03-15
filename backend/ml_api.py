from fastapi import FastAPI
from pydantic import BaseModel
import sys
import os

sys.path.append(os.path.abspath("../src"))

from preprocessing import clean_text
from labeling import classify_row
from department_mapping import DEPARTMENT_MAP

app = FastAPI()


class Complaint(BaseModel):
    text: str


@app.post("/predict")

def predict(data: Complaint):

    processed = clean_text(data.text)

    multi_labels, primary = classify_row(processed)

    department = DEPARTMENT_MAP.get(primary, "General Medicine")

    return {
        "processed_text": processed,
        "primary_classification": primary,
        "department": department
    }