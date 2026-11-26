from models import (
    User,
    Customer,
    Product,
    RawMaterial,
    StockLedger,
    Supplier,
    Purchase,
    PurchaseItem,
    BOM,
    BOMItem,
    ProductionRun,
    ProductionMaterial,
    FinishedGoodsLedger
)

model_list = [
    User,
    Customer,
    Product,
    RawMaterial,
    StockLedger,
    Supplier,
    Purchase,
    PurchaseItem,
    BOM,
    BOMItem,
    ProductionRun,
    ProductionMaterial,
    FinishedGoodsLedger
]

for model in model_list:
    print(f"{model.__name__}: {model.__tablename__}")

print("\nAll 13 models loaded successfully!")