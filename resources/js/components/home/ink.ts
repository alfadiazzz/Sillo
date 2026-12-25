const VERTEX = `attribute vec2 at; varying vec2 uv;
void main() { uv = at * 0.5 + 0.5; gl_Position = vec4(at, 0.0, 1.0); }`;

/** Tinta tumbuh dari bawah sampai menutup layar, lalu larut mulai dari tengah. */
const FRAGMENT = `precision highp float;
varying vec2 uv; uniform float progress; uniform float aspect;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float cloud(vec2 p) {
    float sum = 0.0; float size = 0.5;
    for (int i = 0; i < 6; i++) { sum += noise(p) * size; p = p * 2.03 + 17.0; size *= 0.5; }
    return smoothstep(0.2, 0.8, sum);
}
void main() {
    vec2 p = vec2(uv.x * aspect, uv.y);
    float grow = smoothstep(0.0, 0.48, progress) * 1.3;
    float melt = smoothstep(0.5, 1.0, progress) * 1.3;
    float rise = cloud(p * 3.2) * 0.55 + uv.y * 0.45;
    float reach = cloud(p * 3.6 + 40.0) * 0.6 + clamp(length((uv - 0.5) * vec2(1.0, 0.85)) * 1.45, 0.0, 1.0) * 0.4;
    float ink = smoothstep(rise, rise + 0.16, grow) * (1.0 - smoothstep(reach, reach + 0.16, melt));
    gl_FragColor = vec4(vec3(0.078, 0.125, 0.11) * ink, ink);
}`;

/** Tirai tinta di atas adegan penutup. Mengembalikan null kalau WebGL tidak ada. */
export function createInk(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl', { antialias: false });

    if (!gl) {
        return null;
    }

    const program = gl.createProgram();

    for (const [type, source] of [
        [gl.VERTEX_SHADER, VERTEX],
        [gl.FRAGMENT_SHADER, FRAGMENT],
    ] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
    }

    gl.bindAttribLocation(program, 0, 'at');
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    // Satu segitiga yang lebih besar daripada layar.
    gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 3, -1, -1, 3]),
        gl.STATIC_DRAW,
    );
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const progressAt = gl.getUniformLocation(program, 'progress');
    const aspectAt = gl.getUniformLocation(program, 'aspect');

    return {
        draw(progress: number) {
            // Tepi tintanya lembut, jadi setengah resolusi sudah cukup.
            const width = Math.ceil(canvas.clientWidth / 1.5);
            const height = Math.ceil(canvas.clientHeight / 1.5);

            if (canvas.width !== width || canvas.height !== height) {
                canvas.width = width;
                canvas.height = height;
                gl.viewport(0, 0, width, height);
            }

            gl.uniform1f(progressAt, progress);
            gl.uniform1f(aspectAt, width / Math.max(1, height));
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
    };
}
