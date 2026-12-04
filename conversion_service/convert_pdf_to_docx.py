"""
Standalone High-Fidelity PDF to DOCX converter script using pdf2docx.
Can be invoked from CLI, Electron Node.js subprocess, or Vite dev server middleware.
"""
import sys
import os
import json
import traceback


def convert_pdf_to_docx(input_pdf: str, output_docx: str, password: str = None) -> dict:
    if not os.path.exists(input_pdf):
        return {"success": False, "error": f"Input PDF not found: {input_pdf}"}

    try:
        from pdf2docx import Converter

        # Keep CLI/Electron conversions on the same TJ word-spacing repair as
        # the FastAPI converter. This script is invoked by absolute path, so
        # expose the workspace package root explicitly.
        import importlib.util
        spacing_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "converters", "pdf_text_spacing.py")
        spacing_spec = importlib.util.spec_from_file_location("pdf_text_spacing", spacing_path)
        spacing_module = importlib.util.module_from_spec(spacing_spec)
        spacing_spec.loader.exec_module(spacing_module)
        spacing_module.restore_pdf2docx_word_spacing()

        os.makedirs(os.path.dirname(os.path.abspath(output_docx)), exist_ok=True)

        cv = Converter(input_pdf, password=password)
        cv.convert(output_docx)
        cv.close()

        if not os.path.exists(output_docx) or os.path.getsize(output_docx) == 0:
            return {"success": False, "error": "pdf2docx produced an empty or missing output file."}

        return {
            "success": True,
            "input_pdf": input_pdf,
            "output_docx": output_docx,
            "size_bytes": os.path.getsize(output_docx)
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "traceback": traceback.format_exc()
        }


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print(json.dumps({"success": False, "error": "Usage: python convert_pdf_to_docx.py <input.pdf> <output.docx> [password]"}))
        sys.exit(1)

    in_pdf = sys.argv[1]
    out_docx = sys.argv[2]
    pwd = sys.argv[3] if len(sys.argv) > 3 else None

    result = convert_pdf_to_docx(in_pdf, out_docx, pwd)
    print(json.dumps(result))
    if not result.get("success"):
        sys.exit(1)
