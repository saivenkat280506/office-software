"""
Preprocessing module: encoding normalization, HTML sanitization & critical CSS inlining,
PDF image/font/metadata extraction, and LaTeX math preparation.
"""
from .encoding import normalize_encoding
from .html_cleaner import clean_and_inline_html
from .pdf_preprocessor import preprocess_pdf, ExtractedPdfAssets
from .latex_preprocessor import preprocess_latex

__all__ = [
    "normalize_encoding",
    "clean_and_inline_html",
    "preprocess_pdf",
    "ExtractedPdfAssets",
    "preprocess_latex",
]
