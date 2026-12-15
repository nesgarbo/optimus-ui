import type { Preset } from '@openng/optimus-ui-themes/types';
import type { LaraBaseDesignTokens } from './base/index.d';

import accordion from '@openng/optimus-ui-themes/lara/accordion';
import aiassistview from '@openng/optimus-ui-themes/lara/aiassistview';
import animatedtimeline from '@openng/optimus-ui-themes/lara/animatedtimeline';
import backgroundbeams from '@openng/optimus-ui-themes/lara/backgroundbeams';
import bentogrid from '@openng/optimus-ui-themes/lara/bentogrid';
import borderBeam from '@openng/optimus-ui-themes/lara/borderbeam';
import circularText from '@openng/optimus-ui-themes/lara/circulartext';
import connectionBeam from '@openng/optimus-ui-themes/lara/connectionbeam';
import crypticText from '@openng/optimus-ui-themes/lara/cryptictext';
import darkVeil from '@openng/optimus-ui-themes/lara/darkveil';
import dotpattern from '@openng/optimus-ui-themes/lara/dotpattern';
import dottedMap from '@openng/optimus-ui-themes/lara/dottedmap';
import electricBorder from '@openng/optimus-ui-themes/lara/electricborder';
import fade from '@openng/optimus-ui-themes/lara/fade';
import faultyTerminal from '@openng/optimus-ui-themes/lara/faultyterminal';
import flickeringgrid from '@openng/optimus-ui-themes/lara/flickeringgrid';
import floodlight from '@openng/optimus-ui-themes/lara/floodlight';
import fuzzyText from '@openng/optimus-ui-themes/lara/fuzzytext';
import galaxy from '@openng/optimus-ui-themes/lara/galaxy';
import glitchText from '@openng/optimus-ui-themes/lara/glitchtext';
import globe from '@openng/optimus-ui-themes/lara/globe';
import gradientText from '@openng/optimus-ui-themes/lara/gradienttext';
import gridpattern from '@openng/optimus-ui-themes/lara/gridpattern';
import gridscan from '@openng/optimus-ui-themes/lara/gridscan';
import halo from '@openng/optimus-ui-themes/lara/halo';
import highlighter from '@openng/optimus-ui-themes/lara/highlighter';
import lamp from '@openng/optimus-ui-themes/lara/lamp';
import lavaLamp from '@openng/optimus-ui-themes/lara/lavalamp';
import lightfall from '@openng/optimus-ui-themes/lara/lightfall';
import lightning from '@openng/optimus-ui-themes/lara/lightning';
import lightRays from '@openng/optimus-ui-themes/lara/lightrays';
import marquee from '@openng/optimus-ui-themes/lara/marquee';
import meteors from '@openng/optimus-ui-themes/lara/meteors';
import neonUnderline from '@openng/optimus-ui-themes/lara/neonunderline';
import noise from '@openng/optimus-ui-themes/lara/noise';
import numberTicker from '@openng/optimus-ui-themes/lara/numberticker';
import orb from '@openng/optimus-ui-themes/lara/orb';
import particles from '@openng/optimus-ui-themes/lara/particles';
import retrogrid from '@openng/optimus-ui-themes/lara/retrogrid';
import rippleeffect from '@openng/optimus-ui-themes/lara/rippleeffect';
import scrollbar from '@openng/optimus-ui-themes/lara/scrollbar';
import shineBorder from '@openng/optimus-ui-themes/lara/shineborder';
import shinyText from '@openng/optimus-ui-themes/lara/shinytext';
import silk from '@openng/optimus-ui-themes/lara/silk';
import splitText from '@openng/optimus-ui-themes/lara/splittext';
import spotlight from '@openng/optimus-ui-themes/lara/spotlight';
import starrysky from '@openng/optimus-ui-themes/lara/starrysky';
import steelBeams from '@openng/optimus-ui-themes/lara/steelbeams';
import swapgrid from '@openng/optimus-ui-themes/lara/swapgrid';
import themetoggle from '@openng/optimus-ui-themes/lara/themetoggle';
import threeGlobe from '@openng/optimus-ui-themes/lara/threeglobe';
import tracingbeam from '@openng/optimus-ui-themes/lara/tracingbeam';
import typewriter from '@openng/optimus-ui-themes/lara/typewriter';
import vortex from '@openng/optimus-ui-themes/lara/vortex';
import wordMorph from '@openng/optimus-ui-themes/lara/wordmorph';
import wordPullup from '@openng/optimus-ui-themes/lara/wordpullup';
import wordRotation from '@openng/optimus-ui-themes/lara/wordrotation';
import aurora from '@openng/optimus-ui-themes/lara/aurora';
import autocomplete from '@openng/optimus-ui-themes/lara/autocomplete';
import avatar from '@openng/optimus-ui-themes/lara/avatar';
import badge from '@openng/optimus-ui-themes/lara/badge';
import barcode from '@openng/optimus-ui-themes/lara/barcode';
import base from '@openng/optimus-ui-themes/lara/base';
import blockeditor from '@openng/optimus-ui-themes/lara/blockeditor';
import blockui from '@openng/optimus-ui-themes/lara/blockui';
import breadcrumb from '@openng/optimus-ui-themes/lara/breadcrumb';
import button from '@openng/optimus-ui-themes/lara/button';
import card from '@openng/optimus-ui-themes/lara/card';
import carousel from '@openng/optimus-ui-themes/lara/carousel';
import cascadeselect from '@openng/optimus-ui-themes/lara/cascadeselect';
import charts from '@openng/optimus-ui-themes/lara/charts';
import checkbox from '@openng/optimus-ui-themes/lara/checkbox';
import chip from '@openng/optimus-ui-themes/lara/chip';
import colorpicker from '@openng/optimus-ui-themes/lara/colorpicker';
import confirmdialog from '@openng/optimus-ui-themes/lara/confirmdialog';
import confirmpopup from '@openng/optimus-ui-themes/lara/confirmpopup';
import contextmenu from '@openng/optimus-ui-themes/lara/contextmenu';
import cropper from '@openng/optimus-ui-themes/lara/cropper';
import dashboardlayout from '@openng/optimus-ui-themes/lara/dashboardlayout';
import dataGrid from '@openng/optimus-ui-themes/lara/datagrid';
import datatable from '@openng/optimus-ui-themes/lara/datatable';
import dataview from '@openng/optimus-ui-themes/lara/dataview';
import datepicker from '@openng/optimus-ui-themes/lara/datepicker';
import diagram from '@openng/optimus-ui-themes/lara/diagram';
import dialog from '@openng/optimus-ui-themes/lara/dialog';
import divider from '@openng/optimus-ui-themes/lara/divider';
import dock from '@openng/optimus-ui-themes/lara/dock';
import drawer from '@openng/optimus-ui-themes/lara/drawer';
import fieldset from '@openng/optimus-ui-themes/lara/fieldset';
import fileupload from '@openng/optimus-ui-themes/lara/fileupload';
import floatlabel from '@openng/optimus-ui-themes/lara/floatlabel';
import galleria from '@openng/optimus-ui-themes/lara/galleria';
import gantt from '@openng/optimus-ui-themes/lara/gantt';
import gauge from '@openng/optimus-ui-themes/lara/gauge';
import iconfield from '@openng/optimus-ui-themes/lara/iconfield';
import iftalabel from '@openng/optimus-ui-themes/lara/iftalabel';
import image from '@openng/optimus-ui-themes/lara/image';
import imagecompare from '@openng/optimus-ui-themes/lara/imagecompare';
import inlinemessage from '@openng/optimus-ui-themes/lara/inlinemessage';
import inplace from '@openng/optimus-ui-themes/lara/inplace';
import inputchips from '@openng/optimus-ui-themes/lara/inputchips';
import inputgroup from '@openng/optimus-ui-themes/lara/inputgroup';
import inputnumber from '@openng/optimus-ui-themes/lara/inputnumber';
import inputotp from '@openng/optimus-ui-themes/lara/inputotp';
import inputtext from '@openng/optimus-ui-themes/lara/inputtext';
import knob from '@openng/optimus-ui-themes/lara/knob';
import listbox from '@openng/optimus-ui-themes/lara/listbox';
import map from '@openng/optimus-ui-themes/lara/map';
import megamenu from '@openng/optimus-ui-themes/lara/megamenu';
import mention from '@openng/optimus-ui-themes/lara/mention';
import menu from '@openng/optimus-ui-themes/lara/menu';
import menubar from '@openng/optimus-ui-themes/lara/menubar';
import message from '@openng/optimus-ui-themes/lara/message';
import metergroup from '@openng/optimus-ui-themes/lara/metergroup';
import multiselect from '@openng/optimus-ui-themes/lara/multiselect';
import orderlist from '@openng/optimus-ui-themes/lara/orderlist';
import organizationchart from '@openng/optimus-ui-themes/lara/organizationchart';
import overlaybadge from '@openng/optimus-ui-themes/lara/overlaybadge';
import paginator from '@openng/optimus-ui-themes/lara/paginator';
import panel from '@openng/optimus-ui-themes/lara/panel';
import panelmenu from '@openng/optimus-ui-themes/lara/panelmenu';
import password from '@openng/optimus-ui-themes/lara/password';
import pdfeditor from '@openng/optimus-ui-themes/lara/pdfeditor';
import picklist from '@openng/optimus-ui-themes/lara/picklist';
import popover from '@openng/optimus-ui-themes/lara/popover';
import progressbar from '@openng/optimus-ui-themes/lara/progressbar';
import progressspinner from '@openng/optimus-ui-themes/lara/progressspinner';
import querybuilder from '@openng/optimus-ui-themes/lara/querybuilder';
import radiobutton from '@openng/optimus-ui-themes/lara/radiobutton';
import rating from '@openng/optimus-ui-themes/lara/rating';
import ripple from '@openng/optimus-ui-themes/lara/ripple';
import scrollpanel from '@openng/optimus-ui-themes/lara/scrollpanel';
import select from '@openng/optimus-ui-themes/lara/select';
import selectbutton from '@openng/optimus-ui-themes/lara/selectbutton';
import signature from '@openng/optimus-ui-themes/lara/signature';
import skeleton from '@openng/optimus-ui-themes/lara/skeleton';
import slider from '@openng/optimus-ui-themes/lara/slider';
import speeddial from '@openng/optimus-ui-themes/lara/speeddial';
import splitbutton from '@openng/optimus-ui-themes/lara/splitbutton';
import splitter from '@openng/optimus-ui-themes/lara/splitter';
import spreadsheet from '@openng/optimus-ui-themes/lara/spreadsheet';
import stepper from '@openng/optimus-ui-themes/lara/stepper';
import steps from '@openng/optimus-ui-themes/lara/steps';
import tabmenu from '@openng/optimus-ui-themes/lara/tabmenu';
import tabs from '@openng/optimus-ui-themes/lara/tabs';
import tabview from '@openng/optimus-ui-themes/lara/tabview';
import tag from '@openng/optimus-ui-themes/lara/tag';
import taskboard from '@openng/optimus-ui-themes/lara/taskboard';
import terminal from '@openng/optimus-ui-themes/lara/terminal';
import textarea from '@openng/optimus-ui-themes/lara/textarea';
import editor from '@openng/optimus-ui-themes/lara/editor';
import tieredmenu from '@openng/optimus-ui-themes/lara/tieredmenu';
import scheduler from '@openng/optimus-ui-themes/lara/scheduler';
import timeline from '@openng/optimus-ui-themes/lara/timeline';
import toast from '@openng/optimus-ui-themes/lara/toast';
import togglebutton from '@openng/optimus-ui-themes/lara/togglebutton';
import toggleswitch from '@openng/optimus-ui-themes/lara/toggleswitch';
import toolbar from '@openng/optimus-ui-themes/lara/toolbar';
import tooltip from '@openng/optimus-ui-themes/lara/tooltip';
import tree from '@openng/optimus-ui-themes/lara/tree';
import treeselect from '@openng/optimus-ui-themes/lara/treeselect';
import treetable from '@openng/optimus-ui-themes/lara/treetable';
import virtualscroller from '@openng/optimus-ui-themes/lara/virtualscroller';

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
        cropper,
        dashboardlayout,
        datepicker,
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
        dataview,
        dataGrid,
        datatable,
        diagram,
        dialog,
        divider,
        dock,
        drawer,
        fieldset,
        fileupload,
        gantt,
        gauge,
        iftalabel,
        floatlabel,
        galleria,
        iconfield,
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
        pdfeditor,
        popover,
        paginator,
        password,
        panel,
        panelmenu,
        picklist,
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
        splitter,
        splitbutton,
        spreadsheet,
        stepper,
        steps,
        tabmenu,
        tabs,
        tabview,
        textarea,
        editor,
        tieredmenu,
        tag,
        taskboard,
        terminal,
        scheduler,
        timeline,
        togglebutton,
        toggleswitch,
        tree,
        treeselect,
        treetable,
        toast,
        toolbar,
        tooltip,
        virtualscroller
    }
} satisfies Preset<LaraBaseDesignTokens>;
