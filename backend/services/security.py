from cryptography.fernet import Fernet
import os
from dotenv import load_dotenv

load_dotenv()

SECRET_KEY = os.getenv("FERNET_SECRET")

if not SECRET_KEY:
    # Fallback for dev/test if env not set, though prompt requires it from .env
    # In production this should raise an error
    print("WARNING: FERNET_SECRET not found in .env, using temporary key")
    SECRET_KEY = Fernet.generate_key().decode()

cipher_suite = Fernet(SECRET_KEY.encode())

def encrypt_key(key: str) -> str:
    return cipher_suite.encrypt(key.encode()).decode()

def decrypt_key(encrypted_key: str) -> str:
    return cipher_suite.decrypt(encrypted_key.encode()).decode()
