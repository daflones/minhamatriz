import '@testing-library/jest-dom/vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { JournalPage } from './JournalPage';

const mock=vi.hoisted(()=>({userId:'a' as string|null, fail:false, calls:[] as string[]}));
vi.mock('@/features/auth/auth-context',()=>({useAuth:()=>({user:mock.userId?{id:mock.userId}:null,loading:false,configured:true})}));
vi.mock('@/lib/supabase',()=>({supabase:{from:()=>({select:()=>({eq:(_field:string,id:string)=>{
  mock.calls.push(id);
  const order=()=>({order:()=>({range:async()=>({data:mock.fail?null:[{id:'entry-'+id,body:'Página da conta '+id,mood:null,created_at:'2026-12-01T12:00:00Z',updated_at:'2026-12-01T12:00:00Z'}],error:mock.fail?new Error('offline'):null})})});
  return {order};
}})})}}}));
const tree=()=> <MemoryRouter><JournalPage/></MemoryRouter>;
describe('Diário por conta',()=>{
  beforeEach(()=>{mock.userId='a';mock.fail=false;mock.calls.length=0;localStorage.clear();});
  it('não carrega o diário local antigo e limpa conteúdo e rascunho na troca de conta',async()=>{
    localStorage.setItem('mm:diario',JSON.stringify([{text:'Texto local sem titular identificado'}]));
    const view=render(tree());
    await screen.findByText('Página da conta a');
    fireEvent.change(screen.getByRole('textbox',{name:'Texto da página'}),{target:{value:'Rascunho privado'}});
    expect(screen.queryByText('Texto local sem titular identificado')).not.toBeInTheDocument();
    mock.userId='b';view.rerender(tree());
    expect(screen.queryByText('Página da conta a')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox',{name:'Texto da página'})).toHaveValue('');
    await screen.findByText('Página da conta b');
    expect(mock.calls).toEqual(expect.arrayContaining(['a','b']));
    expect(localStorage.getItem('mm:diario')).toContain('Texto local sem titular identificado');
  });
  it('não carrega páginas sem autenticação',()=>{
    mock.userId=null;render(tree());
    expect(screen.getByRole('link',{name:'Entrar na minha conta'})).toBeInTheDocument();
    expect(mock.calls).toHaveLength(0);
  });
  it('informa falha de leitura sem apresentar dados de outro armazenamento',async()=>{
    mock.fail=true;render(tree());
    await waitFor(()=>expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar suas páginas'));
    expect(screen.queryByText('Página da conta a')).not.toBeInTheDocument();
  });
});
