import { describe, it, expect, beforeEach } from 'vitest';
import { useEditorStore } from '../src/stores/editorStore';
import { TextElement, ShapeElement } from '../src/types/editor';

describe('Editor Store & Canvas Engine', () => {
  beforeEach(() => {
    useEditorStore.setState({
      project: {
        id: 'test_proj',
        name: 'Test Project',
        width: 1280,
        height: 720,
        backgroundColor: '#0F0F14',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        elements: [],
      },
      selectedId: null,
      past: [],
      future: [],
      zoom: 1,
      pan: { x: 0, y: 0 },
    });
  });

  it('AC-04: adds and updates a text element', () => {
    const store = useEditorStore.getState();

    const textEl: TextElement = {
      id: 'text_1',
      name: 'Main Title',
      type: 'text',
      x: 100,
      y: 100,
      width: 400,
      height: 80,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      text: 'HELLO VYRA',
      fontSize: 64,
      fontFamily: 'Bebas Neue',
      fontWeight: 'bold',
      fill: '#FFFFFF',
      align: 'center',
      lineHeight: 1,
      letterSpacing: 2,
    };

    store.addElement(textEl);

    expect(useEditorStore.getState().project.elements).toHaveLength(1);
    expect(useEditorStore.getState().selectedId).toBe('text_1');

    // Update text content and fill
    store.updateElement('text_1', { text: 'UPDATED TITLE', fill: '#FACC15' });

    const updated = useEditorStore.getState().project.elements[0] as TextElement;
    expect(updated.text).toBe('UPDATED TITLE');
    expect(updated.fill).toBe('#FACC15');
  });

  it('AC-06: reorders layers (Z-index hierarchy)', () => {
    const store = useEditorStore.getState();

    const el1: ShapeElement = {
      id: 'el_1',
      name: 'Layer 1 (Bottom)',
      type: 'rect',
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      fill: '#111',
      stroke: '',
      strokeWidth: 0,
    };

    const el2: ShapeElement = {
      id: 'el_2',
      name: 'Layer 2 (Middle)',
      type: 'rect',
      x: 50,
      y: 50,
      width: 100,
      height: 100,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      fill: '#222',
      stroke: '',
      strokeWidth: 0,
    };

    const el3: ShapeElement = {
      id: 'el_3',
      name: 'Layer 3 (Top)',
      type: 'rect',
      x: 100,
      y: 100,
      width: 100,
      height: 100,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      fill: '#333',
      stroke: '',
      strokeWidth: 0,
    };

    store.addElement(el1);
    store.addElement(el2);
    store.addElement(el3);

    expect(useEditorStore.getState().project.elements.map((e) => e.id)).toEqual(['el_1', 'el_2', 'el_3']);

    // Send el_3 to back (should become index 0)
    store.sendToBack('el_3');
    expect(useEditorStore.getState().project.elements.map((e) => e.id)).toEqual(['el_3', 'el_1', 'el_2']);

    // Bring el_3 forward (should swap with el_1)
    store.bringForward('el_3');
    expect(useEditorStore.getState().project.elements.map((e) => e.id)).toEqual(['el_1', 'el_3', 'el_2']);

    // Bring el_1 to front (should become last index)
    store.bringToFront('el_1');
    expect(useEditorStore.getState().project.elements.map((e) => e.id)).toEqual(['el_3', 'el_2', 'el_1']);
  });

  it('AC-07: manages non-blocking Undo and Redo stack', () => {
    const store = useEditorStore.getState();

    const el: ShapeElement = {
      id: 'box_1',
      name: 'Box',
      type: 'rect',
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      fill: '#8B5CF6',
      stroke: '',
      strokeWidth: 0,
    };

    store.addElement(el);
    expect(useEditorStore.getState().project.elements).toHaveLength(1);

    // Mutation 1
    store.updateElement('box_1', { width: 300 });
    expect(useEditorStore.getState().project.elements[0].width).toBe(300);

    // Mutation 2
    store.updateElement('box_1', { width: 500 });
    expect(useEditorStore.getState().project.elements[0].width).toBe(500);

    // Undo mutation 2 -> width 300
    store.undo();
    expect(useEditorStore.getState().project.elements[0].width).toBe(300);

    // Undo mutation 1 -> width 100
    store.undo();
    expect(useEditorStore.getState().project.elements[0].width).toBe(100);

    // Redo -> width 300
    store.redo();
    expect(useEditorStore.getState().project.elements[0].width).toBe(300);
  });

  it('toggles lock and visibility', () => {
    const store = useEditorStore.getState();
    const el: ShapeElement = {
      id: 'box_lock',
      name: 'Box',
      type: 'rect',
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      fill: '#8B5CF6',
      stroke: '',
      strokeWidth: 0,
    };

    store.addElement(el);
    expect(useEditorStore.getState().project.elements[0].locked).toBe(false);

    store.toggleLock('box_lock');
    expect(useEditorStore.getState().project.elements[0].locked).toBe(true);

    store.toggleVisibility('box_lock');
    expect(useEditorStore.getState().project.elements[0].visible).toBe(false);
  });
});

