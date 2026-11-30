# Crea la clave de firma del APK a partir del secreto ANDROID_KEYSTORE_PASS.
# Es determinista: el mismo secreto da siempre la misma clave y el mismo certificado,
# así no hay que guardar ningún archivo y las actualizaciones del APK siempre encajan.
# Uso: python3 clave.py salida.p12   (lee el secreto de KSP; PW = contraseña ASCII del almacén)
import datetime, hashlib, os, sys
from Crypto.PublicKey import RSA
from cryptography import x509
from cryptography.x509.oid import NameOID
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.serialization import pkcs12

secreto = os.environ["KSP"].encode()
semilla = hashlib.sha256(b"la-liguilla-apk-v1" + secreto).digest()

class Flujo:
    def __init__(self, s): self.s, self.n, self.buf = s, 0, b""
    def __call__(self, k):
        while len(self.buf) < k:
            self.buf += hashlib.sha256(self.s + self.n.to_bytes(8, "big")).digest(); self.n += 1
        r, self.buf = self.buf[:k], self.buf[k:]
        return r

clave = serialization.load_pem_private_key(RSA.generate(3072, randfunc=Flujo(semilla)).export_key("PEM", pkcs=8), None)
nombre = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "La Liguilla"),
                    x509.NameAttribute(NameOID.ORGANIZATION_NAME, "Miwue11"),
                    x509.NameAttribute(NameOID.COUNTRY_NAME, "ES")])
cert = (x509.CertificateBuilder().subject_name(nombre).issuer_name(nombre).public_key(clave.public_key())
        .serial_number(int.from_bytes(semilla[:8], "big") >> 1)
        .not_valid_before(datetime.datetime(2026, 1, 1, tzinfo=datetime.timezone.utc))
        .not_valid_after(datetime.datetime(2076, 1, 1, tzinfo=datetime.timezone.utc))
        .sign(clave, hashes.SHA256()))  # RSA PKCS#1 v1.5: firma determinista
with open(sys.argv[1], "wb") as f:
    f.write(pkcs12.serialize_key_and_certificates(b"liguilla", clave, cert, None,
            serialization.BestAvailableEncryption(os.environ.get("PW", os.environ["KSP"]).encode())))
print("SHA256:", cert.fingerprint(hashes.SHA256()).hex(":").upper())
