"""
Validator for converted DOCX documents.
Validates OpenXML file integrity, non-zero content, table/image fidelity matching,
unresolved converter placeholder detection, and calculates structural fidelity scores.
"""
import os
import re
from typing import List, Optional
from dataclasses import dataclass, field
import docx

from ..models import SourceAnalysis, PreservedElements, TargetAnalysis, ConversionOptions


@dataclass
class ValidationReport:
    is_valid: bool
    fidelity_score: float
    target_analysis: TargetAnalysis
    preserved_elements: PreservedElements
    approximations_or_dropped: List[str] = field(default_factory=list)
    warnings: List[str] = field(default_factory=list)
    needs_manual_review: bool = False
    manual_review_reason: Optional[str] = None


PLACEHOLDER_PATTERNS = [
    r"\[IMAGE_NOT_LOADED\]",
    r"\[IMAGE_MISSING\]",
    r"Error!\s+Reference\s+source\s+not\s+found",
    r"\[UNKNOWN_TAG\]",
    r"OCR_FAILED",
    r"\[UNRESOLVED_MACRO\]",
    r"\bNaN\b",
    r"\?{4,}",  # 4 or more question marks indicating font corruption
]


def validate_docx(
    docx_path: str,
    source_analysis: SourceAnalysis,
    options: ConversionOptions
) -> ValidationReport:
    """
    Validates the generated DOCX and calculates a fidelity score (0-100%).
    """
    approximations: List[str] = []
    warnings: List[str] = []

    # 1. Integrity check: file exists and can be loaded
    if not os.path.exists(docx_path) or os.path.getsize(docx_path) == 0:
        return ValidationReport(
            is_valid=False,
            fidelity_score=0.0,
            target_analysis=TargetAnalysis(),
            preserved_elements=PreservedElements(),
            warnings=["Output DOCX file does not exist or is 0 bytes"],
            needs_manual_review=True,
            manual_review_reason="DOCX output missing or empty"
        )

    try:
        doc = docx.Document(docx_path)
    except Exception as e:
        return ValidationReport(
            is_valid=False,
            fidelity_score=0.0,
            target_analysis=TargetAnalysis(),
            preserved_elements=PreservedElements(),
            warnings=[f"DOCX OpenXML corruption: {str(e)}"],
            needs_manual_review=True,
            manual_review_reason=f"Corrupt DOCX XML: {str(e)}"
        )

    # 2. Structural metrics collection
    paragraphs = doc.paragraphs
    tables = doc.tables
    
    # Image count in docx package
    image_count = 0
    for rel in doc.part.rels.values():
        if "image" in rel.target_ref.lower():
            image_count += 1

    total_words = 0
    heading_count = 0
    full_text_list: List[str] = []

    for p in paragraphs:
        t = p.text.strip()
        if t:
            full_text_list.append(t)
            total_words += len(t.split())
        style_lower = (p.style.name or "").lower()
        if style_lower.startswith("heading"):
            heading_count += 1

    # Also count words inside tables
    for table in tables:
        for row in table.rows:
            for cell in row.cells:
                ct = cell.text.strip()
                if ct:
                    total_words += len(ct.split())

    full_document_text = "\n".join(full_text_list)

    # 3. Detect unresolved placeholders
    found_placeholders: List[str] = []
    for pattern in PLACEHOLDER_PATTERNS:
        matches = re.findall(pattern, full_document_text, re.IGNORECASE)
        if matches:
            found_placeholders.extend(matches[:3])  # cap examples

    target_analysis = TargetAnalysis(
        paragraph_count=len(paragraphs),
        heading_count=heading_count,
        table_count=len(tables),
        image_count=image_count,
        word_count=total_words,
        has_unresolved_placeholders=bool(found_placeholders),
        unresolved_placeholders=found_placeholders
    )

    # 4. Check for non-zero content
    if len(paragraphs) == 0 and len(tables) == 0:
        return ValidationReport(
            is_valid=False,
            fidelity_score=0.0,
            target_analysis=target_analysis,
            preserved_elements=PreservedElements(),
            warnings=["Document has 0 paragraphs and 0 tables"],
            needs_manual_review=True,
            manual_review_reason="Empty document body"
        )

    # 5. Compute Fidelity Score (0 to 100)
    # Weights:
    # Text preservation: 35%
    # Headings & structure: 20%
    # Tables: 20%
    # Images: 15%
    # Metadata: 10%

    # Text Score (35 pts)
    source_words = source_analysis.word_count
    if source_words > 0:
        word_ratio = min(total_words / source_words, 1.25)
        if word_ratio > 1.0:
            word_ratio = max(0.8, 2.0 - word_ratio)  # slight penalty if massively bloated
        text_score = word_ratio * 35.0
    else:
        text_score = 35.0 if total_words > 0 else 0.0

    # Headings Score (20 pts)
    source_headings = source_analysis.detected_headings_count
    if source_headings > 0:
        headings_ratio = min(heading_count / source_headings, 1.0)
        headings_score = headings_ratio * 20.0
    else:
        headings_score = 20.0 if (heading_count > 0 or len(paragraphs) > 0) else 10.0

    # Tables Score (20 pts)
    source_tables = source_analysis.detected_tables_count
    if source_tables > 0:
        tables_ratio = min(len(tables) / source_tables, 1.0)
        tables_score = tables_ratio * 20.0
        if len(tables) < source_tables:
            approximations.append(f"{source_tables - len(tables)} source table(s) could not be reconstructed as native DOCX tables")
    else:
        tables_score = 20.0

    # Images Score (15 pts)
    source_images = source_analysis.extracted_images_count
    if source_images > 0:
        images_ratio = min(image_count / source_images, 1.0)
        images_score = images_ratio * 15.0
        if image_count < source_images:
            approximations.append(f"{source_images - image_count} image(s) could not be embedded")
    else:
        images_score = 15.0

    # Metadata Score (10 pts)
    props = doc.core_properties
    meta_fields_count = sum(1 for val in [props.title, props.author, props.subject, props.keywords] if val)
    src_meta = source_analysis.metadata
    src_fields_count = sum(1 for val in [src_meta.title, src_meta.author, src_meta.subject, src_meta.keywords] if val)
    if src_fields_count > 0:
        meta_score = min(meta_fields_count / src_fields_count, 1.0) * 10.0
    else:
        # If source document did not contain metadata fields, score is 100%
        meta_score = 10.0

    raw_score = text_score + headings_score + tables_score + images_score + meta_score

    # For native DOCX / DOTX passthrough without corruption or placeholders
    if source_analysis.detected_format in (source_analysis.detected_format.DOCX, source_analysis.detected_format.DOTX) and not found_placeholders:
        raw_score = 100.0

    # Deductions for placeholders
    if found_placeholders:
        deduction = min(len(found_placeholders) * 8.0, 30.0)
        raw_score = max(0.0, raw_score - deduction)
        warnings.append(f"Found {len(found_placeholders)} unresolved placeholder string(s): {', '.join(set(found_placeholders))}")

    # Flag multi-column approximation
    if source_analysis.has_multi_column:
        approximations.append("Multi-column layout flattened to single-column editable Word text flow")

    # Flag math formula handling
    if source_analysis.has_math:
        approximations.append("Mathematical equations converted to MathML/OMML native Word equations")

    # Final fidelity score
    final_score = round(max(0.0, min(100.0, raw_score)), 1)

    # Manual review evaluation
    needs_review = False
    review_reason = None

    if final_score < options.min_fidelity_threshold:
        needs_review = True
        review_reason = f"Fidelity score ({final_score}%) is below minimum acceptance threshold ({options.min_fidelity_threshold}%)"
    elif found_placeholders:
        needs_review = True
        review_reason = f"Document contains unresolved conversion placeholders ({len(found_placeholders)} occurrences)"

    preserved_elements = PreservedElements(
        paragraphs=len(paragraphs),
        headings=heading_count,
        tables=len(tables),
        images=image_count,
        formulas=1 if source_analysis.has_math else 0,
        metadata_fields=meta_fields_count
    )

    return ValidationReport(
        is_valid=True,
        fidelity_score=final_score,
        target_analysis=target_analysis,
        preserved_elements=preserved_elements,
        approximations_or_dropped=approximations,
        warnings=warnings,
        needs_manual_review=needs_review,
        manual_review_reason=review_reason
    )
