import APIDoc from '@/doc/apidoc/index.json';

/**
 * Pass-through options of Diagram, read from the generated API data. The shared getPTOptions helper looks the interface up under the
 * component name, and here the interface is stored under the key "diagram-passthrough" with the name "DiagramPassThroughOptions", so it is read directly.
 */
export const getPTOptions = () => {
    const interfaces = (APIDoc as any)['diagram-passthrough'].types.interfaces.values;
    const passThrough = interfaces.find((t) => t.name === 'DiagramPassThroughOptions');
    const data: { value: number; label: string; type: string }[] = [];

    for (const [i, prop] of passThrough.props.entries()) {
        data.push({ value: i + 1, label: prop.name, type: prop.type });
    }

    return data;
};
