"""
LaTeX Preprocessor: normalizes LaTeX documents, wraps snippets with standard preambles,
and detects mathematical formulas.
"""
import re
from typing import Tuple, List


def preprocess_latex(latex_content: str) -> Tuple[str, int, List[str]]:
    """
    Cleans and prepares LaTeX source for Pandoc conversion.
    Returns (normalized_latex, formula_count, warnings).
    """
    warnings: List[str] = []
    
    # Count math formulas
    inline_math = len(re.findall(r"(?<!\\)\$(?!\\\$)(.*?)(?<!\\)\$", latex_content))
    display_math = len(re.findall(r"\$\$(.*?)\$\$|\\\[(.*?)\\\]|\\begin\{equation\*?\}(.*?)\\end\{equation\*?\}", latex_content, re.DOTALL))
    total_formulas = inline_math + display_math

    normalized = latex_content.strip()

    # If it is a LaTeX fragment lacking \documentclass and \begin{document}, wrap it
    if "\\documentclass" not in normalized and "\\begin{document}" not in normalized:
        warnings.append("LaTeX fragment detected: wrapped with standard article preamble")
        normalized = (
            "\\documentclass[11pt,a4paper]{article}\n"
            "\\usepackage{amsmath}\n"
            "\\usepackage{amssymb}\n"
            "\\usepackage{graphicx}\n"
            "\\usepackage{hyperref}\n"
            "\\begin{document}\n"
            + normalized +
            "\n\\end{document}\n"
        )

    return normalized, total_formulas, warnings
