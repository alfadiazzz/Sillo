import { Environment, Lightformer } from '@react-three/drei';

/** Pantulan kaca: jendela di kiri, dua bidang tipis di belakang untuk garis tepi, langit-langit redup. */
export default function Reflections() {
    return (
        <Environment resolution={256} frames={1}>
            <color attach="background" args={['#0b120f']} />
            <Lightformer
                form="rect"
                color="#fff0d2"
                intensity={5}
                position={[-5, 3, 3]}
                scale={[1.6, 5, 1]}
            />
            <Lightformer
                form="rect"
                color="#dfeae3"
                intensity={2.2}
                position={[5, 2, 0.5]}
                scale={[0.7, 6, 1]}
            />
            <Lightformer
                form="rect"
                color="#dfeae3"
                intensity={3}
                position={[-4, 2, -3.5]}
                scale={[0.8, 6, 1]}
            />
            <Lightformer
                form="rect"
                color="#fff0d2"
                intensity={3}
                position={[4, 2, -3.5]}
                scale={[0.8, 6, 1]}
            />
            <Lightformer
                form="rect"
                color="#8fa699"
                intensity={0.7}
                position={[0, 7, 0]}
                rotation-x={Math.PI / 2}
                scale={[8, 4, 1]}
            />
        </Environment>
    );
}
