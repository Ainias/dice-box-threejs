import { Mesh } from "three";

const timeNeeded = 0.3;
const startOpacity = 1;
const endOpacity = 0.5;

export function fadeMesh(mesh: Mesh, timeDiff: number){
    const step = (startOpacity - endOpacity) * (timeDiff / timeNeeded);

    mesh.castShadow = false;
    if (Array.isArray(mesh.material)) {
        mesh.material.forEach(mat => {
            mat.transparent = true;
            mat.opacity = Math.max(endOpacity, mat.opacity - step);
        });
        return mesh.material[0].opacity <= endOpacity;
    } else {
        mesh.material.transparent = true;
        mesh.material.opacity = Math.max(endOpacity, mesh.material.opacity - step);
        return mesh.material.opacity <= endOpacity;
    }
}
