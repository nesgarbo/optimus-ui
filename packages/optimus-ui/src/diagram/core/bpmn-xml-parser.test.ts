import { describe, expect, it } from 'vitest';
import { XmlError, lookupNamespace, parseXml, utf8Length, type XmlLimits } from './bpmn-xml-parser';

const limits: XmlLimits = { maxBytes: 1_000_000, maxDepth: 64, maxTokens: 200_000, maxText: 8_000_000 };

const code = (text: string, l: XmlLimits = limits): string => {
    try {
        parseXml(text, l);
    } catch (e) {
        if (e instanceof XmlError) return e.code;

        throw e;
    }

    return 'ok';
};

describe('XML parser', () => {
    it('parses elements, namespaces, shadowing, text and attributes', () => {
        const doc = parseXml(`<?xml version="1.0" encoding="UTF-8"?>\n<a:r xmlns:a="urn:a" xmlns="urn:d" x="1" a:y='2'><c/><a:c xmlns:a="urn:b"> hi <d xmlns=""/></a:c></a:r>`, limits);
        const [c, ac] = doc.root.children;

        expect(doc.root).toMatchObject({ ns: 'urn:a', local: 'r' });
        expect(doc.root.attrs.map((a) => [a.ns, a.local, a.value])).toEqual([
            ['', 'x', '1'],
            ['urn:a', 'y', '2']
        ]);
        expect(c).toMatchObject({ ns: 'urn:d', local: 'c', index: 1 });
        expect(ac).toMatchObject({ ns: 'urn:b', local: 'c', index: 1 });
        expect(ac.text.trim()).toBe('hi');
        expect(ac.children[0].ns).toBe('');
        expect(lookupNamespace(ac, 'a')).toBe('urn:b');
        expect(lookupNamespace(c, 'a')).toBe('urn:a');
    });

    it('decodes predefined and numeric entities, CDATA and normalizes line ends', () => {
        const doc = parseXml(`<r v="a&lt;b&#x26;&#65;&#10;&#9;&quot;&apos;"><![CDATA[<x> & ]]>&amp;&#x1F600;\r\nz<!-- c --></r>`, limits);

        expect(doc.root.attrs[0].value).toBe('a<b&A\n\t"\'');
        expect(doc.root.text).toBe('<x> & &😀\nz');
        expect(parseXml('<r v="a\nb\tc"/>', limits).root.attrs[0].value).toBe('a b c');
    });

    it('counts processing instructions and ignores comments and a BOM', () => {
        const doc = parseXml('﻿<?xml version="1.0"?><!-- a --><?app do?><r/><?after x?>', limits);

        expect(doc.processingInstructions).toBe(2);
        expect(doc.root.local).toBe('r');
    });

    it('rejects DTDs, custom entities and external entities', () => {
        expect(code('<!DOCTYPE r><r/>')).toBe('dtd');
        expect(code('<!DOCTYPE r [<!ENTITY x "y">]><r>&x;</r>')).toBe('dtd');
        expect(code('<r>&x;</r>')).toBe('entity');
        expect(code('<r v="&foo;"/>')).toBe('entity');
        expect(code('<r>&#xFFFE;</r>')).toBe('character');
        expect(code('<r>&#0;</r>')).toBe('character');
        expect(code('<r>&#xD800;</r>')).toBe('character');
        expect(code('<r>a & b</r>')).toBe('syntax');
    });

    it('rejects characters outside the XML character set', () => {
        expect(code('<r>\u0001</r>')).toBe('character');
        expect(code('<r>\uD800</r>')).toBe('character');
        expect(code('<r>\uDC00x</r>')).toBe('character');
        expect(code('<r>￿</r>')).toBe('character');
        expect(code('<r>😀</r>')).toBe('ok');
    });

    it('rejects illegal namespace bindings and duplicate expanded attributes', () => {
        expect(code('<r xmlns:xmlns="urn:x"/>')).toBe('namespace');
        expect(code('<r xmlns:xml="urn:x"/>')).toBe('namespace');
        expect(code('<r xmlns:p="http://www.w3.org/XML/1998/namespace"/>')).toBe('namespace');
        expect(code('<r xmlns:p="http://www.w3.org/2000/xmlns/"/>')).toBe('namespace');
        expect(code('<r xmlns:p="urn:x" xmlns:q=""/>')).toBe('namespace');
        expect(code('<r xmlns:p=""/>')).toBe('namespace');
        expect(code('<q:r/>')).toBe('namespace');
        expect(code('<r q:a="1"/>')).toBe('namespace');
        expect(code('<xmlns:r xmlns:xmlns="urn:x"/>')).toBe('namespace');
        expect(code('<r xmlns:a="urn:x" xmlns:b="urn:x" a:v="1" b:v="2"/>')).toBe('duplicate-attribute');
        expect(code('<r v="1" v="2"/>')).toBe('duplicate-attribute');
        expect(code('<r xmlns:a="urn:x" xmlns:a="urn:y"/>')).toBe('duplicate-attribute');
        expect(code('<r xmlns="urn:x" xmlns=""/>')).toBe('duplicate-attribute');
        expect(code('<r xml:lang="en"/>')).toBe('ok');
        expect(code('<r xmlns="urn:x"><a xmlns=""/></r>')).toBe('ok');
    });

    it('rejects malformed markup', () => {
        for (const bad of [
            '',
            '   ',
            '<r>',
            '<r></s>',
            '<r/><r/>',
            'x<r/>',
            '<r/>x',
            '<r a=1/>',
            '<r a="<"/>',
            '<r a/>',
            '<r a="1"b="2"/>',
            '<r>]]></r>',
            '<r><!-- a -- b --></r>',
            '<r><![CDATA[x</r>',
            '<1r/>',
            '<r:a:b/>',
            '<r><?xml x?></r>',
            '<?xml version="1.1"?><r/>',
            '<?xml version="1.0" encoding="latin1"?><r/>',
            '<![CDATA[x]]><r/>',
            '<r><! x></r>'
        ]) {
            expect(code(bad), bad).not.toBe('ok');
        }
    });

    it('enforces byte, depth, token and text limits', () => {
        expect(code('<r>é</r>', { ...limits, maxBytes: 8 })).toBe('limit-bytes');
        expect(code('<r>é</r>', { ...limits, maxBytes: 9 })).toBe('ok');
        expect(code('<a><b><c/></b></a>', { ...limits, maxDepth: 2 })).toBe('limit-depth');
        expect(code('<a><b><c/></b></a>', { ...limits, maxDepth: 3 })).toBe('ok');
        expect(code('<a x="1" y="2"><b/></a>', { ...limits, maxTokens: 4 })).toBe('limit-tokens');
        expect(code('<r>&amp;&amp;&amp;</r>', { ...limits, maxTokens: 3 })).toBe('limit-tokens');
        expect(code('<r>abcdef</r>', { ...limits, maxText: 5 })).toBe('limit-text');
        expect(code('<r a="abcdef"/>', { ...limits, maxText: 5 })).toBe('limit-text');
        expect(code('<r a="abcde"/>', { ...limits, maxText: 5 })).toBe('ok');
    });

    it('survives deep documents without recursion', () => {
        const depth = 60;

        expect(code(`${'<a>'.repeat(depth)}${'</a>'.repeat(depth)}`)).toBe('ok');
        expect(code(`${'<a>'.repeat(10_000)}`, { ...limits, maxDepth: 64 })).toBe('limit-depth');
    });

    it('measures UTF-8 length like an encoder', () => {
        for (const s of ['', 'abc', 'é', '€', '😀', 'a😀€é']) expect(utf8Length(s)).toBe(new TextEncoder().encode(s).length);
    });
});
