import unittest

from conversion_service.converters.pdf_text_spacing import _fold_space_spans


def span(text, x0, x1):
    return {"chars": [{"c": c} for c in text], "bbox": (x0, 0, x1, 10)}


class FoldSpaceSpansTest(unittest.TestCase):
    def test_space_only_span_joins_the_span_before_it(self):
        folded = _fold_space_spans([span("Sai", 0, 15), span(" ", 15, 18), span("Kumar", 18, 40)])
        text = ["".join(c["c"] for c in s["chars"]) for s in folded]
        self.assertEqual(text, ["Sai ", "Kumar"])
        self.assertEqual(folded[0]["bbox"], (0, 0, 18, 10))


if __name__ == "__main__":
    unittest.main()
