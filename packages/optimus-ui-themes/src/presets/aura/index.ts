import type { Preset } from '@openng/optimus-ui-themes/types';
import type { AuraBaseDesignTokens } from './base/index.d';

import accordion from '@openng/optimus-ui-themes/aura/accordion';
import aiassistview from '@openng/optimus-ui-themes/aura/aiassistview';
import animatedtimeline from '@openng/optimus-ui-themes/aura/animatedtimeline';
import backgroundbeams from '@openng/optimus-ui-themes/aura/backgroundbeams';
import bentogrid from '@openng/optimus-ui-themes/aura/bentogrid';
import borderBeam from '@openng/optimus-ui-themes/aura/borderbeam';
import circularText from '@openng/optimus-ui-themes/aura/circulartext';
import connectionBeam from '@openng/optimus-ui-themes/aura/connectionbeam';
import crypticText from '@openng/optimus-ui-themes/aura/cryptictext';
import darkVeil from '@openng/optimus-ui-themes/aura/darkveil';
import dotpattern from '@openng/optimus-ui-themes/aura/dotpattern';
import dottedMap from '@openng/optimus-ui-themes/aura/dottedmap';
import electricBorder from '@openng/optimus-ui-themes/aura/electricborder';
import fade from '@openng/optimus-ui-themes/aura/fade';
import faultyTerminal from '@openng/optimus-ui-themes/aura/faultyterminal';
import flickeringgrid from '@openng/optimus-ui-themes/aura/flickeringgrid';
import floodlight from '@openng/optimus-ui-themes/aura/floodlight';
import fuzzyText from '@openng/optimus-ui-themes/aura/fuzzytext';
import galaxy from '@openng/optimus-ui-themes/aura/galaxy';
import glitchText from '@openng/optimus-ui-themes/aura/glitchtext';
import globe from '@openng/optimus-ui-themes/aura/globe';
import gradientText from '@openng/optimus-ui-themes/aura/gradienttext';
import gridpattern from '@openng/optimus-ui-themes/aura/gridpattern';
import gridscan from '@openng/optimus-ui-themes/aura/gridscan';
import halo from '@openng/optimus-ui-themes/aura/halo';
import highlighter from '@openng/optimus-ui-themes/aura/highlighter';
import lamp from '@openng/optimus-ui-themes/aura/lamp';
import lavaLamp from '@openng/optimus-ui-themes/aura/lavalamp';
import lightfall from '@openng/optimus-ui-themes/aura/lightfall';
import lightning from '@openng/optimus-ui-themes/aura/lightning';
import lightRays from '@openng/optimus-ui-themes/aura/lightrays';
import marquee from '@openng/optimus-ui-themes/aura/marquee';
import meteors from '@openng/optimus-ui-themes/aura/meteors';
import neonUnderline from '@openng/optimus-ui-themes/aura/neonunderline';
import noise from '@openng/optimus-ui-themes/aura/noise';
import numberTicker from '@openng/optimus-ui-themes/aura/numberticker';
import orb from '@openng/optimus-ui-themes/aura/orb';
import particles from '@openng/optimus-ui-themes/aura/particles';
import retrogrid from '@openng/optimus-ui-themes/aura/retrogrid';
import rippleeffect from '@openng/optimus-ui-themes/aura/rippleeffect';
import scrollbar from '@openng/optimus-ui-themes/aura/scrollbar';
import shineBorder from '@openng/optimus-ui-themes/aura/shineborder';
import shinyText from '@openng/optimus-ui-themes/aura/shinytext';
import silk from '@openng/optimus-ui-themes/aura/silk';
import splitText from '@openng/optimus-ui-themes/aura/splittext';
import spotlight from '@openng/optimus-ui-themes/aura/spotlight';
import starrysky from '@openng/optimus-ui-themes/aura/starrysky';
import steelBeams from '@openng/optimus-ui-themes/aura/steelbeams';
import swapgrid from '@openng/optimus-ui-themes/aura/swapgrid';
import themetoggle from '@openng/optimus-ui-themes/aura/themetoggle';
import threeGlobe from '@openng/optimus-ui-themes/aura/threeglobe';
import tracingbeam from '@openng/optimus-ui-themes/aura/tracingbeam';
import typewriter from '@openng/optimus-ui-themes/aura/typewriter';
import vortex from '@openng/optimus-ui-themes/aura/vortex';
import wordMorph from '@openng/optimus-ui-themes/aura/wordmorph';
import wordPullup from '@openng/optimus-ui-themes/aura/wordpullup';
import wordRotation from '@openng/optimus-ui-themes/aura/wordrotation';
import aurora from '@openng/optimus-ui-themes/aura/aurora';
import autocomplete from '@openng/optimus-ui-themes/aura/autocomplete';
import avatar from '@openng/optimus-ui-themes/aura/avatar';
import badge from '@openng/optimus-ui-themes/aura/badge';
import barcode from '@openng/optimus-ui-themes/aura/barcode';
import base from '@openng/optimus-ui-themes/aura/base';
import blockeditor from '@openng/optimus-ui-themes/aura/blockeditor';
import blockui from '@openng/optimus-ui-themes/aura/blockui';
import breadcrumb from '@openng/optimus-ui-themes/aura/breadcrumb';
import button from '@openng/optimus-ui-themes/aura/button';
import card from '@openng/optimus-ui-themes/aura/card';
import carousel from '@openng/optimus-ui-themes/aura/carousel';
import cascadeselect from '@openng/optimus-ui-themes/aura/cascadeselect';
import charts from '@openng/optimus-ui-themes/aura/charts';
import checkbox from '@openng/optimus-ui-themes/aura/checkbox';
import chip from '@openng/optimus-ui-themes/aura/chip';
import colorpicker from '@openng/optimus-ui-themes/aura/colorpicker';
import confirmdialog from '@openng/optimus-ui-themes/aura/confirmdialog';
import confirmpopup from '@openng/optimus-ui-themes/aura/confirmpopup';
import contextmenu from '@openng/optimus-ui-themes/aura/contextmenu';
import cropper from '@openng/optimus-ui-themes/aura/cropper';
import css from '@openng/optimus-ui-themes/aura/css';
import dashboardlayout from '@openng/optimus-ui-themes/aura/dashboardlayout';
import dataGrid from '@openng/optimus-ui-themes/aura/datagrid';
import datatable from '@openng/optimus-ui-themes/aura/datatable';
import dataview from '@openng/optimus-ui-themes/aura/dataview';
import datepicker from '@openng/optimus-ui-themes/aura/datepicker';
import diagram from '@openng/optimus-ui-themes/aura/diagram';
import dialog from '@openng/optimus-ui-themes/aura/dialog';
import divider from '@openng/optimus-ui-themes/aura/divider';
import dock from '@openng/optimus-ui-themes/aura/dock';
import drawer from '@openng/optimus-ui-themes/aura/drawer';
import fieldset from '@openng/optimus-ui-themes/aura/fieldset';
import fileupload from '@openng/optimus-ui-themes/aura/fileupload';
import floatlabel from '@openng/optimus-ui-themes/aura/floatlabel';
import galleria from '@openng/optimus-ui-themes/aura/galleria';
import gantt from '@openng/optimus-ui-themes/aura/gantt';
import gauge from '@openng/optimus-ui-themes/aura/gauge';
import iconfield from '@openng/optimus-ui-themes/aura/iconfield';
import iftalabel from '@openng/optimus-ui-themes/aura/iftalabel';
import image from '@openng/optimus-ui-themes/aura/image';
import imagecompare from '@openng/optimus-ui-themes/aura/imagecompare';
import inlinemessage from '@openng/optimus-ui-themes/aura/inlinemessage';
import inplace from '@openng/optimus-ui-themes/aura/inplace';
import inputchips from '@openng/optimus-ui-themes/aura/inputchips';
import inputgroup from '@openng/optimus-ui-themes/aura/inputgroup';
import inputnumber from '@openng/optimus-ui-themes/aura/inputnumber';
import inputotp from '@openng/optimus-ui-themes/aura/inputotp';
import inputtext from '@openng/optimus-ui-themes/aura/inputtext';
import knob from '@openng/optimus-ui-themes/aura/knob';
import listbox from '@openng/optimus-ui-themes/aura/listbox';
import map from '@openng/optimus-ui-themes/aura/map';
import megamenu from '@openng/optimus-ui-themes/aura/megamenu';
import mention from '@openng/optimus-ui-themes/aura/mention';
import menu from '@openng/optimus-ui-themes/aura/menu';
import menubar from '@openng/optimus-ui-themes/aura/menubar';
import message from '@openng/optimus-ui-themes/aura/message';
import metergroup from '@openng/optimus-ui-themes/aura/metergroup';
import multiselect from '@openng/optimus-ui-themes/aura/multiselect';
import orderlist from '@openng/optimus-ui-themes/aura/orderlist';
import organizationchart from '@openng/optimus-ui-themes/aura/organizationchart';
import overlaybadge from '@openng/optimus-ui-themes/aura/overlaybadge';
import paginator from '@openng/optimus-ui-themes/aura/paginator';
import panel from '@openng/optimus-ui-themes/aura/panel';
import panelmenu from '@openng/optimus-ui-themes/aura/panelmenu';
import password from '@openng/optimus-ui-themes/aura/password';
import pdfeditor from '@openng/optimus-ui-themes/aura/pdfeditor';
import picklist from '@openng/optimus-ui-themes/aura/picklist';
import popover from '@openng/optimus-ui-themes/aura/popover';
import progressbar from '@openng/optimus-ui-themes/aura/progressbar';
import progressspinner from '@openng/optimus-ui-themes/aura/progressspinner';
import querybuilder from '@openng/optimus-ui-themes/aura/querybuilder';
import radiobutton from '@openng/optimus-ui-themes/aura/radiobutton';
import rating from '@openng/optimus-ui-themes/aura/rating';
import ripple from '@openng/optimus-ui-themes/aura/ripple';
import scrollpanel from '@openng/optimus-ui-themes/aura/scrollpanel';
import select from '@openng/optimus-ui-themes/aura/select';
import selectbutton from '@openng/optimus-ui-themes/aura/selectbutton';
import signature from '@openng/optimus-ui-themes/aura/signature';
import skeleton from '@openng/optimus-ui-themes/aura/skeleton';
import slider from '@openng/optimus-ui-themes/aura/slider';
import speeddial from '@openng/optimus-ui-themes/aura/speeddial';
import splitbutton from '@openng/optimus-ui-themes/aura/splitbutton';
import splitter from '@openng/optimus-ui-themes/aura/splitter';
import spreadsheet from '@openng/optimus-ui-themes/aura/spreadsheet';
import stepper from '@openng/optimus-ui-themes/aura/stepper';
import steps from '@openng/optimus-ui-themes/aura/steps';
import tabmenu from '@openng/optimus-ui-themes/aura/tabmenu';
import tabs from '@openng/optimus-ui-themes/aura/tabs';
import tabview from '@openng/optimus-ui-themes/aura/tabview';
import tag from '@openng/optimus-ui-themes/aura/tag';
import taskboard from '@openng/optimus-ui-themes/aura/taskboard';
import terminal from '@openng/optimus-ui-themes/aura/terminal';
import textarea from '@openng/optimus-ui-themes/aura/textarea';
import editor from '@openng/optimus-ui-themes/aura/editor';
import tieredmenu from '@openng/optimus-ui-themes/aura/tieredmenu';
import scheduler from '@openng/optimus-ui-themes/aura/scheduler';
import timeline from '@openng/optimus-ui-themes/aura/timeline';
import toast from '@openng/optimus-ui-themes/aura/toast';
import togglebutton from '@openng/optimus-ui-themes/aura/togglebutton';
import toggleswitch from '@openng/optimus-ui-themes/aura/toggleswitch';
import toolbar from '@openng/optimus-ui-themes/aura/toolbar';
import tooltip from '@openng/optimus-ui-themes/aura/tooltip';
import tree from '@openng/optimus-ui-themes/aura/tree';
import treeselect from '@openng/optimus-ui-themes/aura/treeselect';
import treetable from '@openng/optimus-ui-themes/aura/treetable';
import virtualscroller from '@openng/optimus-ui-themes/aura/virtualscroller';

export default {
    ...base,
    components: {
        animatedtimeline,
        backgroundbeams,
        bentogrid,
        borderBeam,
        circularText,
        connectionBeam,
        crypticText,
        darkVeil,
        dotpattern,
        dottedMap,
        electricBorder,
        fade,
        faultyTerminal,
        flickeringgrid,
        floodlight,
        fuzzyText,
        galaxy,
        glitchText,
        globe,
        gradientText,
        gridpattern,
        gridscan,
        halo,
        highlighter,
        lamp,
        lavaLamp,
        lightfall,
        lightning,
        lightRays,
        marquee,
        meteors,
        neonUnderline,
        noise,
        numberTicker,
        orb,
        particles,
        retrogrid,
        rippleeffect,
        scrollbar,
        shineBorder,
        shinyText,
        silk,
        splitText,
        spotlight,
        starrysky,
        steelBeams,
        swapgrid,
        themetoggle,
        threeGlobe,
        tracingbeam,
        typewriter,
        vortex,
        wordMorph,
        wordPullup,
        wordRotation,
        accordion,
        aiassistview,
        aurora,
        autocomplete,
        avatar,
        badge,
        barcode,
        blockeditor,
        blockui,
        breadcrumb,
        button,
        card,
        carousel,
        cascadeselect,
        charts,
        checkbox,
        chip,
        colorpicker,
        confirmdialog,
        confirmpopup,
        contextmenu,
        cropper,
        dashboardlayout,
        dataGrid,
        datatable,
        dataview,
        datepicker,
        diagram,
        dialog,
        divider,
        dock,
        drawer,
        fieldset,
        fileupload,
        floatlabel,
        galleria,
        gantt,
        gauge,
        iconfield,
        iftalabel,
        image,
        imagecompare,
        inlinemessage,
        inplace,
        inputchips,
        inputgroup,
        inputnumber,
        inputotp,
        inputtext,
        knob,
        listbox,
        map,
        megamenu,
        mention,
        menu,
        menubar,
        message,
        metergroup,
        multiselect,
        orderlist,
        organizationchart,
        overlaybadge,
        paginator,
        panel,
        panelmenu,
        password,
        pdfeditor,
        picklist,
        popover,
        progressbar,
        progressspinner,
        querybuilder,
        radiobutton,
        rating,
        ripple,
        scrollpanel,
        select,
        selectbutton,
        signature,
        skeleton,
        slider,
        speeddial,
        splitbutton,
        splitter,
        spreadsheet,
        stepper,
        steps,
        tabmenu,
        tabs,
        tabview,
        tag,
        taskboard,
        terminal,
        textarea,
        editor,
        tieredmenu,
        scheduler,
        timeline,
        toast,
        togglebutton,
        toggleswitch,
        toolbar,
        tooltip,
        tree,
        treeselect,
        treetable,
        virtualscroller
    },
    css
} satisfies Preset<AuraBaseDesignTokens>;
