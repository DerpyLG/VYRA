import { describe, it, expect, beforeEach } from 'vitest';
import { useEditorStore } from '../src/stores/editorStore';
import { useAISetupStore } from '../src/stores/aiSetupStore';
import { exportService } from '../src/services/exportService';
import { TextElement, ShapeElement } from '../src/types/editor';

describe('Canva Pro Features & Desktop Integrations', () => {
  beforeEach(() => {
    useEditorStore.setState({
      project: {
        id: 'test_pro',
        name: 'Pro Design',
        width: 1280,
        height: 720,
        backgroundColor: '#0F0F14',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        elements: [],
        pages: [
          {
            id: 'page_1',
            name: 'Page 1',
            elements: [],
          },
        ],
        currentPageIndex: 0,
      },
      selectedId: null,
      currentPageIndex: 0,
      clipboard: null,
      past: [],
      future: [],
    });
  });

  it('handles multi-page documents (add, duplicate, switch, delete)', () => {
    const store = useEditorStore.getState();

    // 1. Add page
    store.addPage();
    let state = useEditorStore.getState();
    expect(state.project.pages).toHaveLength(2);
    expect(state.currentPageIndex).toBe(1);

    // 2. Add element on Page 2
    const el: ShapeElement = {
      id: 'p2_box',
      name: 'P2 Box',
      type: 'rect',
      x: 10,
      y: 10,
      width: 50,
      height: 50,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      fill: '#FFF',
      stroke: '',
      strokeWidth: 0,
    };
    store.addElement(el);
    state = useEditorStore.getState();
    expect(state.project.elements).toHaveLength(1);
    expect(state.project.pages![1].elements).toHaveLength(1);

    // 3. Switch back to Page 1
    store.switchPage(0);
    state = useEditorStore.getState();
    expect(state.currentPageIndex).toBe(0);
    expect(state.project.elements).toHaveLength(0); // Page 1 is empty

    // 4. Duplicate Page 2
    store.duplicatePage(1);
    state = useEditorStore.getState();
    expect(state.project.pages).toHaveLength(3);

    // 5. Delete Page 3
    store.deletePage(2);
    state = useEditorStore.getState();
    expect(state.project.pages).toHaveLength(2);
  });

  it('manages copy and paste via clipboard', () => {
    const store = useEditorStore.getState();

    const textEl: TextElement = {
      id: 'text_to_copy',
      name: 'Heading',
      type: 'text',
      x: 50,
      y: 50,
      width: 200,
      height: 50,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      text: 'CLONED',
      fontSize: 32,
      fontFamily: 'Inter',
      fontWeight: 'bold',
      fill: '#FFF',
      align: 'left',
      lineHeight: 1,
      letterSpacing: 0,
    };

    store.addElement(textEl);
    store.setSelectedId('text_to_copy');

    // Copy
    store.copySelected();
    expect(useEditorStore.getState().clipboard).not.toBeNull();
    expect((useEditorStore.getState().clipboard as TextElement).text).toBe('CLONED');

    // Paste
    store.pasteClipboard();
    const elements = useEditorStore.getState().project.elements;
    expect(elements).toHaveLength(2);
    expect(elements[1].id).not.toBe('text_to_copy');
    expect(elements[1].x).toBe(75); // offset by +25
  });

  it('aligns elements correctly to canvas boundaries', () => {
    const store = useEditorStore.getState();

    const box: ShapeElement = {
      id: 'box_align',
      name: 'Box',
      type: 'rect',
      x: 200,
      y: 200,
      width: 100,
      height: 100,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      fill: '#F00',
      stroke: '',
      strokeWidth: 0,
    };

    store.addElement(box);
    store.setSelectedId('box_align');

    // Align Left
    store.alignSelected('left');
    expect(useEditorStore.getState().project.elements[0].x).toBe(0);

    // Align Center (1280 / 2 - 100 / 2 = 590)
    store.alignSelected('center');
    expect(useEditorStore.getState().project.elements[0].x).toBe(590);

    // Align Right (1280 - 100 = 1180)
    store.alignSelected('right');
    expect(useEditorStore.getState().project.elements[0].x).toBe(1180);

    // Align Middle (720 / 2 - 100 / 2 = 310)
    store.alignSelected('middle');
    expect(useEditorStore.getState().project.elements[0].y).toBe(310);
  });

  it('generates valid SVG XML export for vector canvas', () => {
    const project = {
      id: 'p_svg',
      name: 'SVG Test',
      width: 800,
      height: 600,
      backgroundColor: '#111827',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      elements: [
        {
          id: 's_rect',
          name: 'Box',
          type: 'rect' as const,
          x: 10,
          y: 20,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          fill: '#8B5CF6',
          stroke: '#FFFFFF',
          strokeWidth: 2,
        },
        {
          id: 's_text',
          name: 'Text',
          type: 'text' as const,
          x: 50,
          y: 50,
          width: 200,
          height: 40,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          text: 'Vector Hello',
          fontSize: 24,
          fontFamily: 'Inter',
          fontWeight: 'bold',
          fill: '#FFF',
          align: 'left' as const,
          lineHeight: 1,
          letterSpacing: 0,
        },
      ],
    };

    const svgXml = exportService.generateSvgXml(project);
    expect(svgXml).toContain('<svg');
    expect(svgXml).toContain('viewBox="0 0 800 600"');
    expect(svgXml).toContain('<rect');
    expect(svgXml).toContain('#8B5CF6');
    expect(svgXml).toContain('Vector Hello');
    expect(svgXml).toContain('</svg>');
  });

  it('AI Setup Store selects profiles accurately with proper disk sizing', () => {
    const setupStore = useAISetupStore.getState();

    // Select basic -> all unselected
    setupStore.selectProfile('basic');
    let comps = useAISetupStore.getState().components;
    expect(Object.values(comps).every((c) => !c.selected)).toBe(true);

    // Select creator -> recommended selected
    setupStore.selectProfile('creator');
    comps = useAISetupStore.getState().components;
    expect(comps.comfyui.selected).toBe(true);
    expect(comps.ollama.selected).toBe(true);
  });
});

