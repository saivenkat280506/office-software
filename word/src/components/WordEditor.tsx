import React, { useEffect, useImperativeHandle, forwardRef } from 'react';
import { useEditor, EditorContent, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Table, TableRow, TableCell, TableHeader } from '@tiptap/extension-table';
import Image from '@tiptap/extension-image';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import { FontFamily } from '@tiptap/extension-font-family';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';

export interface WordEditorHandle {
  editor: Editor | null;
  /** Maps the legacy execCommand-style ribbon API onto TipTap commands. */
  format: (command: string, value?: string) => boolean;
}

interface WordEditorProps {
  html: string;
  editable?: boolean;
  onChange?: (html: string, text: string) => void;
}

/**
 * ProseMirror-based Word editing surface (Phase 1). Not yet wired into WordCanvas;
 * it reproduces the ribbon's onFormatText(command, value) contract via `format`.
 */
const WordEditor = forwardRef<WordEditorHandle, WordEditorProps>(
  ({ html, editable = true, onChange }, ref) => {
    const editor = useEditor({
      extensions: [
        StarterKit,
        TextStyle,
        Color,
        FontFamily,
        Highlight.configure({ multicolor: true }),
        TextAlign.configure({ types: ['heading', 'paragraph'] }),
        Subscript,
        Superscript,
        Image,
        Table.configure({ resizable: true }),
        TableRow,
        TableHeader,
        TableCell,
      ],
      content: html,
      editable,
      editorProps: { attributes: { class: 'word-editor-body', spellcheck: 'true' } },
      onUpdate: ({ editor: ed }) => onChange?.(ed.getHTML(), ed.getText()),
    });

    useEffect(() => {
      editor?.setEditable(editable);
    }, [editor, editable]);

    // Sync external content changes (load, template, undo from outside) without clobbering typing.
    useEffect(() => {
      if (editor && !editor.isFocused && html !== editor.getHTML()) {
        editor.commands.setContent(html, { emitUpdate: false });
      }
    }, [editor, html]);

    useImperativeHandle(
      ref,
      () => ({
        editor,
        format: (command, value) => {
          if (!editor) return false;
          const chain = editor.chain().focus();
          switch (command) {
            case 'bold': return chain.toggleBold().run();
            case 'italic': return chain.toggleItalic().run();
            case 'underline': return chain.toggleUnderline().run();
            case 'strikeThrough': return chain.toggleStrike().run();
            case 'subscript': return chain.toggleSubscript().run();
            case 'superscript': return chain.toggleSuperscript().run();
            case 'justifyLeft': return chain.setTextAlign('left').run();
            case 'justifyCenter': return chain.setTextAlign('center').run();
            case 'justifyRight': return chain.setTextAlign('right').run();
            case 'justifyFull': return chain.setTextAlign('justify').run();
            case 'insertUnorderedList': return chain.toggleBulletList().run();
            case 'insertOrderedList': return chain.toggleOrderedList().run();
            case 'foreColor': return value ? chain.setColor(value).run() : chain.unsetColor().run();
            case 'hiliteColor':
            case 'backColor':
              return value ? chain.setHighlight({ color: value }).run() : chain.unsetHighlight().run();
            case 'fontName': return value ? chain.setFontFamily(value).run() : chain.unsetFontFamily().run();
            case 'undo': return chain.undo().run();
            case 'redo': return chain.redo().run();
            case 'removeFormat': return chain.unsetAllMarks().clearNodes().run();
            default: return false;
          }
        },
      }),
      [editor]
    );

    return <EditorContent editor={editor} />;
  }
);

WordEditor.displayName = 'WordEditor';
export default WordEditor;
