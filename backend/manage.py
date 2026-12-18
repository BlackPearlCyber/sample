#!/usr/bin/env python3
import uvicorn
import sys
from app.seed_data import seed

if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "seed":
        print("Seeding database...")
        seed()
    else:
        uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
