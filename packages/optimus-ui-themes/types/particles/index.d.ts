/**
 *
 * Particles Design Tokens
 *
 * @module particles
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace ParticlesTokenSections {
    interface Root {
        /**
         * Background of the element
         *
         * @designToken particles.background
         */
        background?: string;
    }
    interface Particle {
        /**
         * Color of the particles
         *
         * @designToken particles.particle.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface ParticlesDesignTokens extends DesignTokens<ParticlesDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: ParticlesTokenSections.Root;
    /**
     * Used to pass tokens of the particle section
     */
    particle?: ParticlesTokenSections.Particle;
}
