"""
Validation module: inspects DOCX structural integrity, checks for placeholders,
and calculates comprehensive fidelity scores.
"""
from .validator import validate_docx, ValidationReport

__all__ = ["validate_docx", "ValidationReport"]
