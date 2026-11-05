"""
Postprocessing module: DOCX cleanup, heading normalization, image re-linking,
plain text table reconstruction, and metadata injection.
"""
from .docx_cleanup import postprocess_docx, PostprocessingReport

__all__ = ["postprocess_docx", "PostprocessingReport"]
