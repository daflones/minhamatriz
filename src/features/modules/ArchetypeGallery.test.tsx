import '@testing-library/jest-dom/vitest';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ARCANA } from '@domain/index';
import { ArchetypeGallery } from './ArchetypeGallery';

describe('Conexão Arquetípica — coleção global', () => {
  it('navega pelos arcanos e mantém o link do perfil selecionado', () => {
    render(<MemoryRouter initialEntries={['/app/arquetipos']}><ArchetypeGallery /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: ARCANA[0]!.name })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Próximo arcano' }));
    expect(screen.getByRole('heading', { name: ARCANA[1]!.name })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Conhecer este arcano' })).toHaveAttribute('href', '/app/arquetipos/' + ARCANA[1]!.id);
  });
  it('exibe uma moldura por arcano, sem imagens provisórias', () => {
    const { container } = render(<MemoryRouter initialEntries={['/arquetipos']}><ArchetypeGallery /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Todas as cartas' }));
    expect(screen.getAllByRole('link')).toHaveLength(22);
    expect(container.querySelectorAll('img')).toHaveLength(0);
  });
});
