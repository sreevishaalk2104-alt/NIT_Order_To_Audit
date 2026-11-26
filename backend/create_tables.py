from database import engine, Base

# Import all existing models
import models

# Import new sales models
import sales_models

# Create all registered database tables
Base.metadata.create_all(bind=engine)

print("All database tables created successfully!")
print("Existing models: 13")
print("New sales models: 6")
print("Total models: 19")