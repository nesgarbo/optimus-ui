import APIDoc from '@/doc/apidoc/index.json';

/**
 * Pass-through options of AIAssistView, read from the generated API data. The shared getPTOptions helper looks the interface up under the
 * component name, and here the interface is stored under the key "aiassistview" with the name "AssistViewPassThroughOptions", so it is read directly.
 */
export const getPTOptions = () => {
    const interfaces = (APIDoc as any)['aiassistview'].types.interfaces.values;
    const passThrough = interfaces.find((t) => t.name === 'AssistViewPassThroughOptions');
    const data: { value: number; label: string; type: string }[] = [];

    for (const [i, prop] of passThrough.props.entries()) {
        data.push({ value: i + 1, label: prop.name, type: prop.type });
    }

    return data;
};
