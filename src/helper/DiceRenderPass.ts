import { Camera, NoBlending, Scene, ShaderMaterial, Vector2, WebGLRenderer, WebGLRenderTarget } from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

export class DiceRenderPass {
    private readonly nativeSamples: number;
    private readonly drawingBufferSize = new Vector2();
    private target?: WebGLRenderTarget;
    private output?: FullScreenQuad;

    constructor(private readonly renderer: WebGLRenderer) {
        const context = renderer.getContext();
        this.nativeSamples = context.getParameter(context.SAMPLES);
    }

    setSamples(requested?: number) {
        let samples = requested;
        if (requested !== undefined && !(requested > 0)) {
            samples = 0;
        } else if (requested !== undefined && requested !== this.nativeSamples) {
            const context = this.renderer.getContext() as WebGL2RenderingContext;
            const colorSamples: Int32Array = context.getInternalformatParameter(context.RENDERBUFFER, context.RGBA8, context.SAMPLES);
            const depthSamples: Int32Array = context.getInternalformatParameter(context.RENDERBUFFER, context.DEPTH_COMPONENT24, context.SAMPLES);
            const targetSamples = colorSamples.find(
                (count) => count <= requested && depthSamples.includes(count)
            ) ?? 0;
            const nativeSamples = this.nativeSamples <= requested ? this.nativeSamples : 0;
            samples = Math.max(targetSamples, nativeSamples);
        }

        if (samples === this.target?.samples) return;

        this.target?.dispose();
        this.target = samples === undefined || samples === this.nativeSamples
            ? undefined
            : new WebGLRenderTarget(1, 1, { samples });

        if (this.target) {
            this.output ??= new FullScreenQuad(new ShaderMaterial({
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
            }));
            (this.output.material as ShaderMaterial).uniforms.source.value = this.target.texture;
        } else {
            this.output?.material.dispose();
            this.output = undefined;
        }
    }

    render(scene: Scene, camera: Camera) {
        if (!this.target || !this.output) {
            this.renderer.render(scene, camera);
            return;
        }

        const size = this.renderer.getDrawingBufferSize(this.drawingBufferSize);
        if (size.x === 0 || size.y === 0) return;

        this.target.setSize(size.x, size.y);
        this.renderer.setRenderTarget(this.target);
        try {
            this.renderer.render(scene, camera);
        } finally {
            this.renderer.setRenderTarget(null);
        }
        this.output.render(this.renderer);
    }
}
