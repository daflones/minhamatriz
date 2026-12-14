import '@testing-library/jest-dom/vitest';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { AppProviders } from './providers';
import { LandingPage } from '@/features/landing/LandingPage';
import { CalculatorPage } from '@/features/matrix/CalculatorPage';
import { MatrixPage } from '@/features/matrix/MatrixPage';
import { MemoriasPage } from '@/features/memorias/MemoriasPage';
import { CyclesPage } from '@/features/cycles/CyclesPage';
import { DashboardPage } from '@/features/app/DashboardPage';
import { NotFoundPage } from '@/features/modules/NotFoundPage';

function renderRoute(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/', element: <LandingPage /> },
      { path: '/calcular', element: <CalculatorPage /> },
      { path: '/app', element: <DashboardPage /> },
      { path: '/app/matriz', element: <MatrixPage /> },
      { path: '/app/memorias', element: <MemoriasPage /> },
      { path: '/app/ciclos', element: <CyclesPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
    { initialEntries: [path] },
  );
  return render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
}

describe('smoke — rotas renderizam sem erro', () => {
  beforeEach(() => sessionStorage.clear());

  it('landing renderiza hero e CTA', () => {
    renderRoute('/');
    expect(screen.getByText(/Existe mais/i)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /descobrir minha matriz/i }).length).toBeGreaterThan(0);
  });

  it('landing utiliza uma única matriz e apresenta as novas experiências', () => {
    const {container}=renderRoute('/');
    expect(screen.getAllByRole('group',{name:'Diagrama da Matriz do Destino com 32 posições'})).toHaveLength(1);
    const copy = container.cloneNode(true) as HTMLElement;
    copy.querySelectorAll('svg').forEach(svg => svg.remove());
    expect(copy.textContent).not.toMatch(/[—–]/);
    const diagram = screen.getByRole('group',{name:'Diagrama da Matriz do Destino com 32 posições'});
    expect(diagram.closest('.mm-hero-free-map')).not.toBeNull();
    expect(diagram.closest('.mm-hero-product')).toBeNull();
    fireEvent.click(screen.getByRole('button',{name:'Próximo capítulo'}));
    expect(screen.getByText('Capítulo 2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Mantras'}));
    expect(screen.getByText('Prévia da experiência · Ressonância')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Posso começar sem pagar?'}));
    expect(screen.getByText(/O cálculo e a visualização da matriz são gratuitos/)).toBeInTheDocument();
  });

  it('calculadora renderiza formulário', () => {
    renderRoute('/calcular');
    expect(screen.getByRole('button', { name: /revelar minha matriz/i })).toBeInTheDocument();
  });

  it('calculadora mostra a matriz após cálculo', async () => {
    renderRoute('/calcular');
    const input = document.getElementById('birth-date') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '06101987' } });
    fireEvent.change(document.getElementById('full-name') as HTMLInputElement, { target: { value: 'Pessoa Teste' } });
    fireEvent.change(document.getElementById('gender') as HTMLSelectElement, { target: { value: 'feminino' } });
    fireEvent.click(screen.getByRole('button', { name: /revelar minha matriz/i }));
    await waitFor(() => {
      expect(screen.getByText(/Sua essência/i)).toBeInTheDocument();
      expect(screen.getByText(/Matriz de Pessoa/i)).toBeInTheDocument();
    });
  });

  it('páginas autenticadas mostram estado vazio sem matriz', () => {
    renderRoute('/app/matriz');
    expect(screen.getByText(/ainda não foi calculada/i)).toBeInTheDocument();
  });

  it('404 renderiza', () => {
    renderRoute('/rota-inexistente');
    expect(screen.getByText(/não existe/i)).toBeInTheDocument();
  });
});
