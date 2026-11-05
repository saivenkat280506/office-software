"""
Base converter interface and execution report definition.
"""
from abc import ABC, abstractmethod
from typing import List, Optional
from dataclasses import dataclass, field
from ..models import ConversionOptions


@dataclass
class ExecutionReport:
    success: bool
    method_name: str
    output_docx_path: Optional[str] = None
    warnings: List[str] = field(default_factory=list)
    errors: List[str] = field(default_factory=list)
    execution_time_ms: float = 0.0
    stdout: str = ""
    stderr: str = ""
    fallback_recommended: bool = False
    fallback_reason: Optional[str] = None


class BaseConverter(ABC):
    """
    Abstract Base Class for conversion engines.
    """

    @abstractmethod
    def convert(
        self,
        input_path: str,
        output_docx_path: str,
        options: ConversionOptions,
        **kwargs
    ) -> ExecutionReport:
        """
        Executes the conversion from input_path to output_docx_path.
        """
        pass
