"""
Detector module for document format identification, PDF text layer inspection,
and layout/script heuristics.
"""
from .format_detector import FormatDetector, detect_format_and_properties

__all__ = ["FormatDetector", "detect_format_and_properties"]
