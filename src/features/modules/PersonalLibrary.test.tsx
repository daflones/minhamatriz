import '@testing-library/jest-dom/vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ARCANA } from '@domain/index';
import { ArcanoLibraryActions, PersonalLibrary } from './PersonalLibrary';

const auth=vi.hoisted(()=>({id:'account-a' as string|null}));
vi.mock('@/features/auth/auth-context',()=>({useAuth:()=>({user:auth.id?{id:auth.id}:null})}));
const arcano=ARCANA[0]!;
const tree=()=> <MemoryRouter><ArcanoLibraryActions number={arcano.id}/><PersonalLibrary/></MemoryRouter>;
describe('Minha Biblioteca',()=>{
  beforeEach(()=>{localStorage.clear();auth.id='account-a';});
  it('guarda e remove o arcano para a conta autenticada',()=>{
    render(tree());
    fireEvent.click(screen.getByRole('button',{name:'Salvar na Minha Biblioteca'}));
    expect(screen.getByRole('button',{name:'Salvo na Minha Biblioteca'})).toHaveAttribute('aria-pressed','true');
    expect(screen.getAllByRole('link',{name:arcano.name})).toHaveLength(2);
    fireEvent.click(screen.getByRole('button',{name:'Remover '+arcano.name+' dos favoritos'}));
    expect(screen.getByRole('button',{name:'Salvar na Minha Biblioteca'})).toBeInTheDocument();
  });
  it('não apresenta favoritos da conta anterior',()=>{
    const view=render(tree());
    fireEvent.click(screen.getByRole('button',{name:'Salvar na Minha Biblioteca'}));
    auth.id='account-b';view.rerender(tree());
    expect(screen.getByText('Nenhum arcano salvo ainda.')).toBeInTheDocument();
    expect(screen.getByRole('button',{name:'Salvar na Minha Biblioteca'})).toBeInTheDocument();
  });
  it('exige autenticação para guardar',()=>{
    auth.id=null;render(tree());
    expect(screen.getByRole('link',{name:'Entrar para salvar'})).toBeInTheDocument();
    expect(screen.queryByRole('button',{name:'Salvar na Minha Biblioteca'})).not.toBeInTheDocument();
  });
});
