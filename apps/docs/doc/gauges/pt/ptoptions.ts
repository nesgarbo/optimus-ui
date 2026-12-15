import APIDoc from '@/doc/apidoc/index.json';

/**
 * The gauges share one pass-through interface, GaugePassThroughOptions, which the API data keeps under the `gauges` key,
 * so getPTOptions cannot find it by component name.
 */
export const getGaugePTOptions = () => {
    const passThrough = (APIDoc as any).gauges.types.interfaces.values.find((t) => t.name === 'GaugePassThroughOptions');

    return passThrough.props.map((prop, i) => ({
        value: i + 1,
        label: prop.name,
        type: prop.type
    }));
};
