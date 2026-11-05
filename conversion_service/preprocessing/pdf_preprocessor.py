"""
PDF Preprocessor: extracts embedded images, fonts, and metadata from source PDFs
so they can be safely re-linked if dropped during headless conversion.
"""
import io
import os
import tempfile
from typing import List, Dict, Optional, Any
from dataclasses import dataclass, field
import pypdf
from PIL import Image

from ..models import DocumentMetadata


@dataclass
class ExtractedImage:
    id: str
    page_num: int
    file_path: str
    width: int
    height: int
    format: str


@dataclass
class ExtractedPdfAssets:
    images: List[ExtractedImage] = field(default_factory=list)
    fonts: List[str] = field(default_factory=list)
    metadata: DocumentMetadata = field(default_factory=DocumentMetadata)
    temp_dir: Optional[str] = None

    def cleanup(self):
        """Cleanup temporary image extraction files."""
        if self.temp_dir and os.path.exists(self.temp_dir):
            try:
                import shutil
                shutil.rmtree(self.temp_dir, ignore_errors=True)
            except Exception:
                pass


def preprocess_pdf(
    pdf_bytes: bytes,
    password: Optional[str] = None
) -> ExtractedPdfAssets:
    """
    Extracts embedded images, font names, and metadata from a PDF.
    Images are written to a temp folder for potential re-linking during post-processing.
    """
    assets = ExtractedPdfAssets()
    temp_dir = tempfile.mkdtemp(prefix="conv_pdf_assets_")
    assets.temp_dir = temp_dir

    try:
        reader = pypdf.PdfReader(io.BytesIO(pdf_bytes))
        if reader.is_encrypted:
            if password:
                reader.decrypt(password)
            else:
                return assets

        # Metadata
        if reader.metadata:
            m = reader.metadata
            assets.metadata = DocumentMetadata(
                title=m.title or (m.get("/Title") if hasattr(m, "get") else None),
                author=m.author or (m.get("/Author") if hasattr(m, "get") else None),
                subject=m.subject or (m.get("/Subject") if hasattr(m, "get") else None),
                creator=m.creator or (m.get("/Creator") if hasattr(m, "get") else None),
                creation_date=str(m.creation_date) if m.creation_date else None,
                modification_date=str(m.modification_date) if m.modification_date else None,
            )

        font_set = set()
        img_counter = 0

        for page_idx, page in enumerate(reader.pages):
            page_num = page_idx + 1

            # Font extraction from /Resources /Font
            try:
                if "/Resources" in page and "/Font" in page["/Resources"]:
                    fonts_dict = page["/Resources"]["/Font"]
                    if hasattr(fonts_dict, "keys"):
                        for f_key in fonts_dict.keys():
                            f_obj = fonts_dict[f_key]
                            if hasattr(f_obj, "get") and "/BaseFont" in f_obj:
                                b_font = str(f_obj["/BaseFont"]).lstrip("/")
                                font_set.add(b_font)
            except Exception:
                pass

            # Image extraction
            try:
                for img_obj in page.images:
                    img_counter += 1
                    img_name = f"page_{page_num}_img_{img_counter}.{img_obj.name.split('.')[-1] if '.' in img_obj.name else 'png'}"
                    img_path = os.path.join(temp_dir, img_name)
                    
                    with open(img_path, "wb") as f:
                        f.write(img_obj.data)

                    # Inspect dimensions with PIL
                    w, h = 100, 100
                    fmt = "PNG"
                    try:
                        with Image.open(img_path) as pil_img:
                            w, h = pil_img.size
                            fmt = pil_img.format or "PNG"
                    except Exception:
                        pass

                    assets.images.append(
                        ExtractedImage(
                            id=f"img_{img_counter}",
                            page_num=page_num,
                            file_path=img_path,
                            width=w,
                            height=h,
                            format=fmt
                        )
                    )
            except Exception:
                pass

        assets.fonts = sorted(list(font_set))

    except Exception as e:
        pass

    return assets
