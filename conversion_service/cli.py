"""
CLI Interface for Document Conversion Engine.
Usage:
    python -m conversion_service.cli document.pdf [output.docx]
    python -m conversion_service.cli notes.md --json
    python -m conversion_service.cli encrypted.pdf --password secret
"""
import argparse
import json
import os
import sys

from .models import ConversionOptions
from .pipeline import convert_document


def main():
    parser = argparse.ArgumentParser(
        description="High-Fidelity Document Conversion Engine (PDF, MD, HTML, ODT, RTF, LaTeX -> DOCX)"
    )
    parser.add_argument("input_file", help="Path to input document")
    parser.add_argument("output_file", nargs="?", default=None, help="Path for converted output .docx")
    parser.add_argument("--hint", dest="format_hint", help="Format hint (e.g. markdown, html, pdf, latex)")
    parser.add_argument("--password", help="Decryption password for password-protected PDFs")
    parser.add_argument("--json", action="store_true", help="Output fidelity report in JSON format")
    parser.add_argument("--min-fidelity", type=float, default=60.0, help="Minimum fidelity threshold (default: 60.0)")

    args = parser.parse_args()

    if not os.path.exists(args.input_file):
        print(f"Error: Input file '{args.input_file}' does not exist.", file=sys.stderr)
        sys.exit(1)

    options = ConversionOptions(
        format_hint=args.format_hint,
        password=args.password,
        min_fidelity_threshold=args.min_fidelity
    )

    result = convert_document(
        input_source=args.input_file,
        filename=os.path.basename(args.input_file),
        output_docx_path=args.output_file,
        options=options
    )

    if args.json:
        report_data = {
            "success": result.success,
            "docx_path": result.docx_path,
            "error_message": result.error_message,
            "report": result.report.model_dump()
        }
        print(json.dumps(report_data, indent=2))
    else:
        rep = result.report
        print("=" * 60)
        print(" DOCUMENT CONVERSION REPORT")
        print("=" * 60)
        print(f" Source Format       : {rep.source_format}")
        print(f" Conversion Method   : {rep.conversion_method}")
        print(f" Fallback Triggered  : {rep.fallback_triggered}")
        print(f" Fidelity Score      : {rep.fidelity_score} / 100.0")
        print(f" Status              : {'SUCCESS' if result.success else 'FAILED'}")
        print(f" Output DOCX         : {result.docx_path}")
        print(f" Processing Time     : {rep.processing_time_ms} ms")
        print("-" * 60)
        print(" Preserved Elements:")
        print(f"   - Paragraphs      : {rep.preserved_elements.paragraphs}")
        print(f"   - Headings        : {rep.preserved_elements.headings}")
        print(f"   - Tables          : {rep.preserved_elements.tables}")
        print(f"   - Images          : {rep.preserved_elements.images}")
        print(f"   - Formulas        : {rep.preserved_elements.formulas}")
        print(f"   - Metadata fields : {rep.preserved_elements.metadata_fields}")

        if rep.approximations_or_dropped:
            print("-" * 60)
            print(" Approximations or Dropped Elements:")
            for item in rep.approximations_or_dropped:
                print(f"   * {item}")

        if rep.warnings:
            print("-" * 60)
            print(" Warnings:")
            for w in rep.warnings:
                print(f"   ! {w}")

        if rep.needs_manual_review:
            print("-" * 60)
            print(f" ATTENTION: Manual review required! Reason: {rep.manual_review_reason}")

        print("=" * 60)

    if not result.success:
        sys.exit(1)


if __name__ == "__main__":
    main()
