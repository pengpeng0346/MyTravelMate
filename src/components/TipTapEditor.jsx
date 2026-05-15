import React, { useCallback } from 'react';
import { useEditor, EditorContent, NodeViewWrapper, ReactNodeViewRenderer } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TextStyle from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import Image from '@tiptap/extension-image';
import FontFamily from '@tiptap/extension-font-family';
import TextAlign from '@tiptap/extension-text-align';
import ListItem from '@tiptap/extension-list-item';
import FontSize from 'tiptap-extension-font-size';
import {
  Bold, Italic, Heading2, Heading3,
  FileImage as ImageIcon, List, ListOrdered,
  AlignLeft, AlignCenter, AlignRight,
  Undo, Redo
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// --- Custom Image Node View for Resizing ---
const ImageComponent = ({ node, updateAttributes, selected }) => {
  return (
    // Removed 'inline-block' from className to allow CSS to control display behavior based on context
    <NodeViewWrapper className="image-view relative max-w-full">
      <div className={`relative group ${selected ? 'ring-2 ring-blue-500' : ''}`}>
        <img
          src={node.attrs.src}
          alt={node.attrs.alt}
          style={{
            width: node.attrs.width,
            height: 'auto',
            maxWidth: '100%',
          }}
          className="rounded-md"
        />
        {/* Resize Handle (only width for simplicity while maintaining aspect ratio) */}
        <div
          className="absolute bottom-0 right-0 w-4 h-4 bg-blue-500 cursor-nwse-resize rounded-full border-2 border-white opacity-0 group-hover:opacity-100 transition-opacity z-10"
          onMouseDown={(event) => {
            event.preventDefault();
            const startX = event.clientX;
            const startWidth = parseInt(node.attrs.width || '300', 10) || 300;

            const onMouseMove = (moveEvent) => {
              const currentX = moveEvent.clientX;
              const diffX = currentX - startX;
              const newWidth = Math.max(50, startWidth + diffX); // Minimum 50px
              updateAttributes({ width: `${newWidth}px` });
            };

            const onMouseUp = () => {
              document.removeEventListener('mousemove', onMouseMove);
              document.removeEventListener('mouseup', onMouseUp);
            };

            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
          }}
        />
      </div>
    </NodeViewWrapper>
  );
};

// --- Toolbar Component ---
const MenuBar = ({ editor }) => {
  const addImage = useCallback(() => {
    if (!editor) return;

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (event) => {
      const file = event.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (readerEvent) => {
          const content = readerEvent.target.result;
          if (content) {
            editor.chain().focus().setImage({ src: content, width: '400px' }).run();
          }
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  }, [editor]);

  if (!editor) {
    return null;
  }

  // Helper for active button state styles
  const getButtonClass = (isActive) => 
    cn(
      "h-8 w-8 p-1 transition-all",
      isActive 
        ? 'bg-blue-100 text-blue-700 shadow-inner' 
        : 'hover:bg-gray-100 text-gray-700'
    );

  return (
    <div className="border-b p-2 flex flex-wrap gap-1 items-center bg-gray-50/80 backdrop-blur rounded-t-lg sticky top-0 z-10">
      
      {/* Undo / Redo */}
      <div className="flex items-center gap-0.5 mr-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().chain().focus().undo().run()}
          className="h-8 w-8 p-1"
          title="Undo"
        >
          <Undo className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().chain().focus().redo().run()}
          className="h-8 w-8 p-1"
          title="Redo"
        >
          <Redo className="w-4 h-4" />
        </Button>
      </div>

      <div className="w-px h-5 bg-gray-300 mx-1" />

      {/* Formatting */}
      <div className="flex items-center gap-0.5">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={getButtonClass(editor.isActive('bold'))}
          title="Bold"
        >
          <Bold className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={getButtonClass(editor.isActive('italic'))}
          title="Italic"
        >
          <Italic className="w-4 h-4" />
        </Button>
      </div>

      <div className="w-px h-5 bg-gray-300 mx-1" />

      {/* Headings */}
      <div className="flex items-center gap-0.5">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={getButtonClass(editor.isActive('heading', { level: 2 }))}
          title="Heading 2"
        >
          <Heading2 className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          className={getButtonClass(editor.isActive('heading', { level: 3 }))}
          title="Heading 3"
        >
          <Heading3 className="w-4 h-4" />
        </Button>
      </div>

      <div className="w-px h-5 bg-gray-300 mx-1" />

      {/* Font Family, Size & Color */}
      <div className="flex items-center gap-2 mr-1">
        <div className="w-32">
            <Select
                onValueChange={(value) => {
                    if (value === 'default') {
                        editor.chain().focus().unsetFontFamily().run();
                    } else {
                        editor.chain().focus().setFontFamily(value).run();
                    }
                }}
                value={editor.getAttributes('textStyle').fontFamily || 'default'}
            >
                <SelectTrigger className="h-8 text-xs bg-transparent border-gray-200">
                    <SelectValue placeholder="Font" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="default">Default</SelectItem>
                    <SelectItem value="Inter, sans-serif" style={{ fontFamily: 'Inter, sans-serif' }}>Inter</SelectItem>
                    <SelectItem value="Georgia, serif" style={{ fontFamily: 'Georgia, serif' }}>Georgia</SelectItem>
                    <SelectItem value="'Times New Roman', serif" style={{ fontFamily: "'Times New Roman', serif" }}>Times New Roman</SelectItem>
                    <SelectItem value="Arial, sans-serif" style={{ fontFamily: 'Arial, sans-serif' }}>Arial</SelectItem>
                    <SelectItem value="'Courier New', monospace" style={{ fontFamily: "'Courier New', monospace" }}>Courier New</SelectItem>
                    <SelectItem value="'Malgun Gothic', sans-serif" style={{ fontFamily: "'Malgun Gothic', sans-serif" }}>맑은 고딕</SelectItem>
                    <SelectItem value="'Nanum Gothic', sans-serif" style={{ fontFamily: "'Nanum Gothic', sans-serif" }}>나눔 고딕</SelectItem>
                    <SelectItem value="'Nanum Myeongjo', serif" style={{ fontFamily: "'Nanum Myeongjo', serif" }}>나눔 명조</SelectItem>
                </SelectContent>
            </Select>
        </div>
        <div className="w-24">
            <Select
                onValueChange={(value) => editor.chain().focus().setFontSize(value).run()}
                value={editor.getAttributes('textStyle').fontSize || '16px'}
            >
                <SelectTrigger className="h-8 text-xs bg-transparent border-gray-200">
                    <SelectValue placeholder="Size" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="12px">12px</SelectItem>
                    <SelectItem value="14px">14px</SelectItem>
                    <SelectItem value="16px">16px</SelectItem>
                    <SelectItem value="18px">18px</SelectItem>
                    <SelectItem value="20px">20px</SelectItem>
                    <SelectItem value="24px">24px</SelectItem>
                    <SelectItem value="30px">30px</SelectItem>
                </SelectContent>
            </Select>
        </div>
        
        <div className="relative w-7 h-7 overflow-hidden rounded-full border border-gray-200 cursor-pointer shadow-sm hover:shadow-md transition-shadow">
           <input
            type="color"
            onInput={event => editor.chain().focus().setColor(event.target.value).run()}
            value={editor.getAttributes('textStyle').color || '#000000'}
            className="absolute -top-2 -left-2 w-12 h-12 p-0 border-none bg-transparent cursor-pointer"
            title="Text Color"
          />
        </div>
      </div>

      <div className="w-px h-5 bg-gray-300 mx-1" />

      {/* Alignment */}
      <div className="flex items-center gap-0.5">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().setTextAlign('left').run()}
          className={getButtonClass(editor.isActive({ textAlign: 'left' }))}
          title="Align Left"
        >
          <AlignLeft className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().setTextAlign('center').run()}
          className={getButtonClass(editor.isActive({ textAlign: 'center' }))}
          title="Align Center"
        >
          <AlignCenter className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().setTextAlign('right').run()}
          className={getButtonClass(editor.isActive({ textAlign: 'right' }))}
          title="Align Right"
        >
          <AlignRight className="w-4 h-4" />
        </Button>
      </div>

      <div className="w-px h-5 bg-gray-300 mx-1" />

      {/* Lists */}
      <div className="flex items-center gap-0.5">
        <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={getButtonClass(editor.isActive('bulletList'))}
            title="Bullet List"
        >
            <List className="w-4 h-4" />
        </Button>
        <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={getButtonClass(editor.isActive('orderedList'))}
            title="Ordered List"
        >
            <ListOrdered className="w-4 h-4" />
        </Button>
      </div>

      <div className="w-px h-5 bg-gray-300 mx-1" />

      {/* Image */}
      <Button
        variant="ghost"
        size="sm"
        onClick={addImage}
        className="h-8 w-8 p-1 hover:bg-gray-100 text-gray-700"
        title="Insert Image"
      >
        <ImageIcon className="w-4 h-4" />
      </Button>
    </div>
  );
};

// --- Main Editor Component ---
const TipTapEditor = ({ initialContent = '', onChange }) => {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [2, 3], 
        },
        bulletList: {
          keepMarks: true,
          keepAttributes: false,
        },
        orderedList: {
          keepMarks: true,
          keepAttributes: false,
        },
      }),
      TextStyle,
      Color,
      FontFamily,
      FontSize,
      ListItem,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
        alignments: ['left', 'center', 'right', 'justify'],
      }),
      Image.configure({
        allowBase64: true,
        inline: true, // Critical for text-align to work on parent paragraph
      }).extend({
        addNodeView() {
          return ReactNodeViewRenderer(ImageComponent);
        },
        addAttributes() {
            return {
                ...this.parent?.(),
                width: {
                    default: '100%',
                    renderHTML: attributes => ({
                        width: attributes.width,
                        style: `width: ${attributes.width}`
                    }),
                    parseHTML: element => element.style.width || element.getAttribute('width'),
                },
                height: {
                    default: 'auto',
                    renderHTML: attributes => ({
                        height: attributes.height,
                        style: `height: ${attributes.height}`
                    }),
                }
            };
        }
      }),
    ],
    content: initialContent,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
        attributes: {
            class: 'prose prose-sm sm:prose lg:prose-lg xl:prose-xl focus:outline-none min-h-[300px] p-6 max-w-none text-gray-800'
        }
    }
  });

  return (
    <div className="border rounded-lg shadow-sm bg-white overflow-hidden flex flex-col ring-1 ring-gray-200 focus-within:ring-2 focus-within:ring-blue-500/50 transition-all duration-200">
      <MenuBar editor={editor} />
      <div className="flex-grow overflow-y-auto max-h-[700px] bg-white cursor-text" onClick={() => editor?.chain().focus().run()}>
        <style>{`
          /* Custom styles to prevent prose conflicts and ensure editor looks good */
          .ProseMirror p.is-editor-empty:first-child::before {
            content: attr(data-placeholder);
            float: left;
            color: #adb5bd;
            pointer-events: none;
            height: 0;
          }
          .ProseMirror {
             outline: none !important;
          }
          /* Ensure headings inside typography plugin respect editor font sizes if set inline, 
             but default to good sizes if not */
          .prose h1 { font-size: 2.25em; margin-top: 0; margin-bottom: 0.5em; line-height: 1.2; }
          .prose h2 { font-size: 1.75em; margin-top: 1.5em; margin-bottom: 0.5em; line-height: 1.3; }
          .prose h3 { font-size: 1.5em; margin-top: 1.2em; margin-bottom: 0.5em; line-height: 1.4; }
          
          /* List styles */
          .prose ul { list-style-type: disc; padding-left: 1.5em; margin-top: 0.5em; margin-bottom: 0.5em; }
          .prose ol { list-style-type: decimal; padding-left: 1.5em; margin-top: 0.5em; margin-bottom: 0.5em; }
          .prose li { margin-top: 0.25em; margin-bottom: 0.25em; }

          /* Image & NodeView Styles */
          .image-view {
             display: inline-block; /* Default state: inline with text */
             line-height: 0; 
             max-width: 100%;
             user-select: none;
          }
          .image-view img {
             display: block;
             max-width: 100%;
             height: auto;
          }

          /* 
            CRITICAL: Force block behavior + auto margins when parent is aligned.
            This ensures that even if 'inline: true' is used, visually it behaves
            like a centered block element when the user clicks 'Center Align'.
          */
          
          /* Center Alignment */
          .ProseMirror p[style*="text-align: center"] .image-view,
          .ProseMirror p[style*="text-align:center"] .image-view {
             display: block;
             margin-left: auto;
             margin-right: auto;
             width: fit-content;
          }

          /* Right Alignment */
          .ProseMirror p[style*="text-align: right"] .image-view,
          .ProseMirror p[style*="text-align:right"] .image-view {
             display: block;
             margin-left: auto;
             margin-right: 0;
             width: fit-content;
          }
        `}</style>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
};

export default TipTapEditor;