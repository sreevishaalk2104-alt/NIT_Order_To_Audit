from decimal import Decimal, ROUND_HALF_UP

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import SessionLocal
from models import (
    BOM,
    BOMItem,
    RawMaterial,
    ProductionRun,
    ProductionMaterial,
)
from auth import get_current_user


router = APIRouter(
    prefix="/reports/production",
    tags=["Production Variance Reports"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def calculate_variance(planned, actual):
    planned = Decimal(str(planned or 0))
    actual = Decimal(str(actual or 0))

    if planned == 0:
        return Decimal("0.00")

    return (
        (actual - planned) / planned * Decimal("100")
    ).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


@router.get("/variance")
def get_production_variance(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    runs = db.query(ProductionRun).order_by(
        ProductionRun.id.desc()
    ).all()

    reports = []

    for run in runs:
        bom = db.query(BOM).filter(BOM.id == run.bom_id).first()

        if not bom:
            continue

        planned_output = Decimal(str(run.planned_output or 0))
        actual_output = Decimal(str(run.actual_good_output or 0))

        output_variance = actual_output - planned_output

        output_variance_percent = calculate_variance(
            planned_output,
            actual_output
        )

        production_materials = db.query(
            ProductionMaterial
        ).filter(
            ProductionMaterial.production_run_id == run.id
        ).all()

        material_variances = []

        for item in production_materials:
            material = db.query(RawMaterial).filter(
                RawMaterial.id == item.material_id
            ).first()

            planned = Decimal(str(item.planned_quantity or 0))
            actual = Decimal(str(item.actual_quantity or 0))

            variance = actual - planned

            material_variances.append({
                "material_name": material.material_name if material else "Unknown",
                "unit": material.unit if material else None,
                "planned_quantity": str(planned),
                "actual_quantity": str(actual),
                "variance_quantity": str(variance),
                "variance_percentage": str(
                    calculate_variance(planned, actual)
                )
            })

        reports.append({
            "batch_number": run.batch_number,
            "production_date": str(run.production_date),
            "status": run.status,
            "planned_output": str(planned_output),
            "actual_good_output": str(actual_output),
            "output_variance": str(output_variance),
            "yield_variance_percentage": str(output_variance_percent),
            "material_variances": material_variances
        })

    return {
        "total_production_runs": len(reports),
        "reports": reports
    }