"""
Encoding normalization utility.
Normalizes arbitrary text encodings (UTF-8, UTF-16, Windows-1252, ISO-8859-1) to UTF-8
and strips Byte Order Marks (BOM).
"""
import codecs
from typing import Tuple


def normalize_encoding(raw_bytes: bytes) -> Tuple[bytes, str]:
    """
    Detects and converts raw byte content into normalized UTF-8 bytes without BOM.
    Returns (normalized_utf8_bytes, detected_encoding_name).
    """
    # 1. Check common Byte Order Marks (BOM)
    if raw_bytes.startswith(codecs.BOM_UTF8):
        return raw_bytes[len(codecs.BOM_UTF8):], "utf-8-sig"
    if raw_bytes.startswith(codecs.BOM_UTF16_LE):
        decoded = raw_bytes[len(codecs.BOM_UTF16_LE):].decode("utf-16-le", errors="replace")
        return decoded.encode("utf-8"), "utf-16-le"
    if raw_bytes.startswith(codecs.BOM_UTF16_BE):
        decoded = raw_bytes[len(codecs.BOM_UTF16_BE):].decode("utf-16-be", errors="replace")
        return decoded.encode("utf-8"), "utf-16-be"

    # 2. Try direct UTF-8 decoding
    try:
        raw_bytes.decode("utf-8")
        return raw_bytes, "utf-8"
    except UnicodeDecodeError:
        pass

    # 3. Fallback encodings to try
    encodings_to_try = ["windows-1252", "iso-8859-1", "cp1251", "shift_jis", "gb18030"]
    for enc in encodings_to_try:
        try:
            decoded = raw_bytes.decode(enc)
            return decoded.encode("utf-8"), enc
        except Exception:
            continue

    # 4. Ultimate fallback: decode with replacement characters
    decoded = raw_bytes.decode("utf-8", errors="replace")
    return decoded.encode("utf-8"), "utf-8-replaced"
