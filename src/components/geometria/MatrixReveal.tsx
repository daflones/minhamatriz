import { MatrixDiagram, type MatrixDiagramProps } from '@/components/domain/MatrixDiagram';

/**
 * MatrixReveal — animação de formação progressiva do diagrama real:
 * linhas estruturais se desenham, casas surgem em cascata e a roda
 * externa materializa por último. Respeita prefers-reduced-motion.
 */
export function MatrixReveal(props: MatrixDiagramProps) {
  return <MatrixDiagram {...props} reveal />;
}
