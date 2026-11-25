import { Line } from '@react-three/drei';
import * as THREE from 'three';
import type { StructuralFrameworkData } from '../../model/structuralFramework';
import type { StructuralModelData } from '../../model/structuralModel';
import type { ClippingPlanesState } from '../../types/viewport';

interface SectionCutPlaneProps {
  structuralModel: StructuralModelData;
  framework: StructuralFrameworkData;
  clipping: ClippingPlanesState;
  maxVisualY: number;
}

export function SectionCutPlane({
  structuralModel,
  framework,
  clipping,
  maxVisualY,
}: SectionCutPlaneProps) {
  const { building } = structuralModel.config;
  const halfL = building.lengthFt / 2 + 24;
  const halfW = building.widthFt / 2 + 24;
  const minY = structuralModel.elevations.bottomOfFoundationFt - 8;
  const maxY = Math.max(maxVisualY, framework.secondFloorFflFt) + 16;
  const midY = (minY + maxY) / 2;
  const height = maxY - minY;

  return (
    <group name="interactive-xyz-clipping-planes">
      {clipping.x.enabled && (
        <group>
          <mesh
            position={[clipping.x.positionFt, midY, 0]}
            rotation={[0, Math.PI / 2, 0]}
            renderOrder={12}
          >
            <planeGeometry args={[halfW * 2, height]} />
            <meshBasicMaterial
              color="#dc2626"
              transparent
              opacity={0.07}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <Line
            points={[
              [clipping.x.positionFt, minY, -halfW],
              [clipping.x.positionFt, minY, halfW],
              [clipping.x.positionFt, maxY, halfW],
              [clipping.x.positionFt, maxY, -halfW],
              [clipping.x.positionFt, minY, -halfW],
            ]}
            color="#dc2626"
            lineWidth={2}
          />
        </group>
      )}

      {clipping.y.enabled && (
        <group>
          <mesh
            position={[0, clipping.y.positionFt, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            renderOrder={12}
          >
            <planeGeometry args={[halfL * 2, halfW * 2]} />
            <meshBasicMaterial
              color="#16a34a"
              transparent
              opacity={0.07}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <Line
            points={[
              [-halfL, clipping.y.positionFt, -halfW],
              [halfL, clipping.y.positionFt, -halfW],
              [halfL, clipping.y.positionFt, halfW],
              [-halfL, clipping.y.positionFt, halfW],
              [-halfL, clipping.y.positionFt, -halfW],
            ]}
            color="#16a34a"
            lineWidth={2}
          />
        </group>
      )}

      {clipping.z.enabled && (
        <group>
          <mesh position={[0, midY, clipping.z.positionFt]} renderOrder={12}>
            <planeGeometry args={[halfL * 2, height]} />
            <meshBasicMaterial
              color="#0284c7"
              transparent
              opacity={0.07}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <Line
            points={[
              [-halfL, minY, clipping.z.positionFt],
              [halfL, minY, clipping.z.positionFt],
              [halfL, maxY, clipping.z.positionFt],
              [-halfL, maxY, clipping.z.positionFt],
              [-halfL, minY, clipping.z.positionFt],
            ]}
            color="#0284c7"
            lineWidth={2}
          />
        </group>
      )}
    </group>
  );
}
