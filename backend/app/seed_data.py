from app.database import SessionLocal, init_db
from app.models.user import User, UserRole
from app.models.customer import Customer
from app.models.milk_entry import MilkEntry
from app.models.payment import Payment
from app.models.expense import Expense, ExpenseCategory
from app.models.holiday import Holiday, HolidayStatus
from app.models.extra_request import ExtraRequest, ExtraRequestStatus
from app.models.notification import Notification
from app.models.milk_price import MilkPrice
from app.models.invoice import Invoice, InvoiceType, InvoiceStatus
from app.models.settings import Settings
from app.utils.auth import get_password_hash
from datetime import date, timedelta
import random

def seed():
    init_db()
    db = SessionLocal()
    
    admin = db.query(User).filter(User.role == UserRole.ADMIN).first()
    if not admin:
        admin = User(
            email="admin@milkdistribution.com",
            username="admin",
            hashed_password=get_password_hash("Admin@123"),
            role=UserRole.ADMIN
        )
        db.add(admin)
        db.commit()
        db.refresh(admin)
    
    if db.query(Customer).count() > 0:
        db.close()
        return
    
    settings = Settings(business_name="முத்து செல்வி பால் பண்ணை")
    db.add(settings)
    
    milk_types = ["cow", "buffalo", "a2", "mixed"]
    prices = {"cow": 60, "buffalo": 70, "a2": 90, "mixed": 65}
    
    for mt, pr in prices.items():
        mp = MilkPrice(milk_type=mt, price_per_liter=pr, effective_date=date.today(), created_by=admin.id)
        db.add(mp)
    
    customers_data = [
        {"name": "Kumar", "mobile": "9876543210", "area": "North Zone", "milk_type": "cow", "price": 60, "morning": 2.0, "evening": 1.0},
        {"name": "Raja", "mobile": "9876543211", "area": "North Zone", "milk_type": "buffalo", "price": 70, "morning": 1.5, "evening": 1.5},
        {"name": "Priya", "mobile": "9876543212", "area": "South Zone", "milk_type": "a2", "price": 90, "morning": 1.0, "evening": 0.5},
        {"name": "Selvi", "mobile": "9876543213", "area": "East Zone", "milk_type": "cow", "price": 60, "morning": 3.0, "evening": 2.0},
        {"name": "Mani", "mobile": "9876543214", "area": "West Zone", "milk_type": "mixed", "price": 65, "morning": 2.0, "evening": 1.0},
        {"name": "Anbu", "mobile": "9876543215", "area": "South Zone", "milk_type": "cow", "price": 60, "morning": 1.0, "evening": 1.0},
        {"name": "Devi", "mobile": "9876543216", "area": "North Zone", "milk_type": "buffalo", "price": 70, "morning": 2.5, "evening": 0.0},
        {"name": "Gopal", "mobile": "9876543217", "area": "East Zone", "milk_type": "cow", "price": 60, "morning": 1.5, "evening": 1.5},
    ]
    
    customers = []
    for idx, c in enumerate(customers_data):
        customer = Customer(
            customer_id=f"CUST{idx+1:05d}",
            name=c["name"],
            mobile=c["mobile"],
            whatsapp=c["mobile"],
            address=f"{idx+1}, Main Street",
            delivery_area=c["area"],
            milk_type=c["milk_type"],
            price_per_liter=c["price"],
            morning_quantity=c["morning"],
            evening_quantity=c["evening"],
            is_active=True,
            created_by=admin.id
        )
        db.add(customer)
        db.flush()
        
        user = User(
            email=f"{c['name'].lower()}@example.com",
            username=c['name'].lower(),
            hashed_password=get_password_hash("Customer@123"),
            role=UserRole.CUSTOMER,
            customer_id=customer.id,
            is_active=True
        )
        db.add(user)
        customers.append(customer)
    
    db.commit()
    
    today = date.today()
    for i in range(30):
        d = today - timedelta(days=29 - i)
        for customer in customers:
            morning = customer.morning_quantity + random.uniform(-0.5, 0.5)
            evening = customer.evening_quantity + random.uniform(-0.5, 0.5)
            extra = random.choice([0, 0, 0, 0.5, 1.0])
            returned = random.choice([0, 0, 0, 0, 0.25])
            morning = max(0, round(morning, 2))
            evening = max(0, round(evening, 2))
            total = morning + evening + extra - returned
            
            entry = MilkEntry(
                customer_id=customer.id,
                entry_date=d,
                morning_quantity=morning,
                evening_quantity=evening,
                extra_quantity=extra,
                returned_quantity=returned,
                total_quantity=round(total, 2),
                price_per_liter=customer.price_per_liter,
                amount=round(total * customer.price_per_liter, 2),
                created_by=admin.id
            )
            db.add(entry)
    
    db.commit()
    
    for customer in customers:
        total_amount = db.query(MilkEntry.amount).filter(
            MilkEntry.customer_id == customer.id
        ).all()
        total = sum(a[0] for a in total_amount)
        
        inv = Invoice(
            invoice_number=f"INV-2024-{customer.id:06d}",
            customer_id=customer.id,
            invoice_type="monthly",
            period_start=today - timedelta(days=30),
            period_end=today,
            total_amount=total,
            paid_amount=total * 0.7,
            pending_amount=total * 0.3,
            status=InvoiceStatus.PARTIAL,
            created_by=admin.id
        )
        db.add(inv)
    
    db.commit()
    
    for i, customer in enumerate(customers):
        for j in range(random.randint(1, 3)):
            payment_date = today - timedelta(days=random.randint(1, 28))
            amount = random.uniform(500, 2000)
            methods = ["cash", "upi", "bank_transfer", "cheque"]
            payment = Payment(
                customer_id=customer.id,
                amount=round(amount, 2),
                payment_date=payment_date,
                payment_method=random.choice(methods),
                receipt_number=f"RCPT-{payment_date.strftime('%Y%m%d')}-{random.randint(1000, 9999)}",
                created_by=admin.id
            )
            db.add(payment)
    
    db.commit()
    
    expense_categories = ["cow_feed", "medicine", "electricity", "transport", "salary", "maintenance", "other"]
    for i in range(20):
        d = today - timedelta(days=random.randint(1, 30))
        expense = Expense(
            category=random.choice(expense_categories),
            amount=random.uniform(100, 5000),
            expense_date=d,
            description=f"Expense {i+1}",
            created_by=admin.id
        )
        db.add(expense)
    
    db.commit()
    
    for i, customer in enumerate(customers):
        if i % 3 == 0:
            holiday = Holiday(
                customer_id=customer.id,
                start_date=today + timedelta(days=5),
                end_date=today + timedelta(days=7),
                reason="Personal holiday",
                status=HolidayStatus.PENDING
            )
            db.add(holiday)
    
    db.commit()
    
    for i, customer in enumerate(customers):
        if i % 2 == 0:
            req = ExtraRequest(
                customer_id=customer.id,
                request_date=today + timedelta(days=1),
                quantity=1.0,
                reason="Need extra milk",
                status=ExtraRequestStatus.PENDING
            )
            db.add(req)
    
    db.commit()
    
    for customer in customers:
        user = db.query(User).filter(User.customer_id == customer.id).first()
        if user:
            notif = Notification(
                user_id=user.id,
                title="Welcome",
                message=f"Welcome {customer.name}! Your account has been created.",
                type="info"
            )
            db.add(notif)
    
    db.commit()
    db.close()
    print("Seed data created successfully!")

if __name__ == "__main__":
    seed()
