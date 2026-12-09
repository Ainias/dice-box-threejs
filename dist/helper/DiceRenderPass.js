import { NoBlending, ShaderMaterial, Vector2, WebGLRenderTarget } from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
export class DiceRenderPass {
    constructor(renderer) {
        this.renderer = renderer;
        this.drawingBufferSize = new Vector2();
        const context = renderer.getContext();
        this.nativeSamples = context.getParameter(context.SAMPLES);
    }
    setSamples(requested) {
        var _a, _b, _c, _d, _e;
        let samples = requested;
        if (requested !== undefined && !(requested > 0)) {
            samples = 0;
        }
        else if (requested !== undefined && requested !== this.nativeSamples) {
            const context = this.renderer.getContext();
            const colorSamples = context.getInternalformatParameter(context.RENDERBUFFER, context.RGBA8, context.SAMPLES);
            const depthSamples = context.getInternalformatParameter(context.RENDERBUFFER, context.DEPTH_COMPONENT24, context.SAMPLES);
            const targetSamples = (_a = colorSamples.find((count) => count <= requested && depthSamples.includes(count))) !== null && _a !== void 0 ? _a : 0;
            const nativeSamples = this.nativeSamples <= requested ? this.nativeSamples : 0;
            samples = Math.max(targetSamples, nativeSamples);
        }
        if (samples === ((_b = this.target) === null || _b === void 0 ? void 0 : _b.samples))
            return;
        (_c = this.target) === null || _c === void 0 ? void 0 : _c.dispose();
        this.target = samples === undefined || samples === this.nativeSamples
            ? undefined
            : new WebGLRenderTarget(1, 1, { samples });
        if (this.target) {
            (_d = this.output) !== null && _d !== void 0 ? _d : (this.output = new FullScreenQuad(new ShaderMaterial({
                uniforms: { source: { value: null } },
                blending: NoBlending,
                depthTest: false,
                depthWrite: false,
                vertexShader: /* glsl */ `
                    varying vec2 textureUv;
                    void main() {
                        textureUv = uv;
                        gl_Position = vec4(position.xy, 0.0, 1.0);
                    }
                `,
                fragmentShader: /* glsl */ `
                    uniform sampler2D source;
                    varying vec2 textureUv;
                    void main() {
                        gl_FragColor = texture2D(source, textureUv);
                        // Convert the unassociated color, then restore premultiplied alpha for the canvas.
                        if (gl_FragColor.a > 0.0) gl_FragColor.rgb /= gl_FragColor.a;
                        #include <tonemapping_fragment>
                        #include <colorspace_fragment>
                        gl_FragColor.rgb *= gl_FragColor.a;
                    }
                `
            })));
            this.output.material.uniforms.source.value = this.target.texture;
        }
        else {
            (_e = this.output) === null || _e === void 0 ? void 0 : _e.material.dispose();
            this.output = undefined;
        }
    }
    render(scene, camera) {
        if (!this.target || !this.output) {
            this.renderer.render(scene, camera);
            return;
        }
        const size = this.renderer.getDrawingBufferSize(this.drawingBufferSize);
        if (size.x === 0 || size.y === 0)
            return;
        this.target.setSize(size.x, size.y);
        this.renderer.setRenderTarget(this.target);
        try {
            this.renderer.render(scene, camera);
        }
        finally {
            this.renderer.setRenderTarget(null);
        }
        this.output.render(this.renderer);
    }
}
//# sourceMappingURL=DiceRenderPass.js.map