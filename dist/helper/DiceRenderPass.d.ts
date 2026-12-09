import { Camera, Scene, WebGLRenderer } from "three";
export declare class DiceRenderPass {
    private readonly renderer;
    private readonly nativeSamples;
    private readonly drawingBufferSize;
    private target?;
    private output?;
    constructor(renderer: WebGLRenderer);
    setSamples(requested?: number): void;
    render(scene: Scene, camera: Camera): void;
}
