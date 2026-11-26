from sales_models import (
    SalesOrder,
    SalesOrderItem,
    SalesInvoice,
    Dispatch,
    Payment,
    SalesAuditLog
)

sales_model_list = [
    SalesOrder,
    SalesOrderItem,
    SalesInvoice,
    Dispatch,
    Payment,
    SalesAuditLog
]

for model in sales_model_list:
    print(f"{model.__name__}: {model.__tablename__}")

print("\nAll 6 sales models loaded successfully!")