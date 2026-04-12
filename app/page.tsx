'use client'
import { supabase } from "@/lib/supabaseClient";
import { useEffect, useState } from "react"
import { User } from "@supabase/supabase-js";

type Task = {
  id: number;
  title: string;
  done: boolean;
};

type Note = {
  id: number;
  title: string;
  content: string;
  created_at: string;
};

export default function Home() {

  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);

  const [task, setTask] = useState('');
  const [tasks, setTasks] = useState<Task[]>([]);

  const [notes, setNotes] = useState<Note[]>([]);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [editNoteTitle, setEditNoteTitle] = useState('');
  const [editNoteContent, setEditNoteContent] = useState('');


  useEffect(() => {
    //Verifica se há login
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    // evento de logar ou deslogar
    const { data: {subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    })

    return () => subscription.unsubscribe();

  }, []);

  useEffect(() => {
    if (user) {
      loadTasks();
      loadNotes();
    } else {
      setTask("");
      setTask("");
    }
  }, [user])

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    if (isLogin) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) alert("Erro ao logar: " + error.message);
    } else {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) alert("Erro ao cadastrar: " + error.message);
      else alert("Conta criada com sucesso! Pode entrar.");
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  async function loadTasks() {
    const { data } = await supabase.from('tasks').select('*').order('id', { ascending: true });
    setTasks(data ?? []);
  }

  async function addTask() {
    await supabase.from('tasks').insert({ title: task, done: false });
    setTask('');
    loadTasks();
  }

  async function completarTask(id: number, statusAtual: boolean) {
    await supabase.from('tasks').update({ done: !statusAtual }).eq('id', id);
    loadTasks();
  }

  async function deletarTask(id: number) {
    await supabase.from('tasks').delete().eq('id', id);
    loadTasks();
  }

  const totalTasks = tasks.length;
  const tasksCompletas = tasks.filter(t => t.done).length;
  const tasksPendentes = totalTasks - tasksCompletas;
  const porcentagemProgresso = totalTasks === 0 ? 0 : Math.round((tasksCompletas / totalTasks) * 100);

  async function loadNotes() {
    const { data } = await supabase.from('notes').select('*').order('created_at', { ascending: false });
    setNotes(data ?? []);
  }

  async function addNote() {
    await supabase.from('notes').insert({ title: noteTitle, content: noteContent });
    setNoteTitle('');
    setNoteContent('');
    loadNotes();
  }

  async function deletarNote(id: number) {
    if (window.confirm("Excluir nota?")) {
      await supabase.from('notes').delete().eq('id', id);
      loadNotes();
    }
  }

  function iniciarEdicao(nota: Note) {
    setEditingNoteId(nota.id);
    setEditNoteTitle(nota.title);
    setEditNoteContent(nota.content);
  }

  async function salvarEdicao(id: number) {
    await supabase.from('notes').update({ title: editNoteTitle, content: editNoteContent }).eq('id', id);
    setEditingNoteId(null);
    loadNotes();
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white p-8 rounded-lg border border-gray-200 shadow-sm w-full max-w-md font-sans text-gray-800">
          <h2 className="text-2xl font-bold mb-6 text-center">
            {isLogin ? 'Entrar no Sistema' : 'Criar Nova Conta'}
          </h2>
          <form onSubmit={handleAuth} className="flex flex-col gap-4">
            <input 
              type="email" 
              placeholder="Seu email" 
              value={email} onChange={e => setEmail(e.target.value)}
              className="p-3 rounded border border-gray-300 focus:outline-none focus:border-blue-500"
              required
            />
            <input 
              type="password" 
              placeholder="Sua senha" 
              value={password} onChange={e => setPassword(e.target.value)}
              className="p-3 rounded border border-gray-300 focus:outline-none focus:border-blue-500"
              required
            />
            <button type="submit" className="p-3 bg-blue-600 text-white font-bold rounded hover:bg-blue-700 transition">
              {isLogin ? 'Entrar' : 'Cadastrar'}
            </button>
          </form>
          <button 
            onClick={() => setIsLogin(!isLogin)} 
            className="w-full mt-4 text-sm text-blue-600 hover:underline"
          >
            {isLogin ? 'Não tem conta? Cadastre-se' : 'Já tem conta? Entre aqui'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto p-10 font-sans text-gray-800">

      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Meu App</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-600 font-medium">
            {user?.email}
          </span>
          <button 
            onClick={handleLogout} 
            className="px-4 py-2 bg-red-100 text-red-600 font-bold rounded hover:bg-red-200 transition"
          >
            Sair
          </button>
        </div>
      </div>
      
      <div className="flex justify-between items-center bg-gray-50 p-6 rounded-lg border border-gray-200 shadow-sm mb-8">
        <div>
          <h2 className="text-xl font-bold mb-2">Estatísticas de Tarefas</h2>
          <p>Total: <strong className="text-gray-900">{totalTasks}</strong></p>
          <p>Concluídas: <strong className="text-green-600">{tasksCompletas}</strong></p>
          <p>Pendentes: <strong className="text-red-500">{tasksPendentes}</strong></p>
        </div>
        <div 
          className="w-20 h-20 rounded-full flex items-center justify-center"
          style={{ background: `conic-gradient(#16a34a ${porcentagemProgresso * 3.6}deg, #e5e7eb 0deg)` }}
        >
          <div className="bg-gray-50 p-2 rounded-full font-bold text-sm">
            {porcentagemProgresso}%
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm mb-8">
        <h2 className="text-xl font-bold mb-4">Minhas Tarefas</h2>
        <div className="flex gap-3 mb-6">
          <input 
            value={task} 
            onChange={(e) => setTask(e.target.value)} 
            placeholder="Digite uma nova tarefa"
            className="flex-1 p-3 rounded border border-gray-300 focus:outline-none focus:border-blue-500 focus:ring-1 transition"
          />
          <button onClick={addTask} className="px-6 py-3 bg-blue-600 text-white font-bold rounded hover:bg-blue-700 transition">
            Adicionar
          </button>
        </div>

        <ul className="list-none p-0 m-0">
          {tasks.map((t) => (
            <li key={t.id} className="flex justify-between items-center py-4 border-b border-gray-100 last:border-0">
              <div className="flex items-center gap-4">
                <input 
                  type="checkbox" 
                  checked={t.done} 
                  onChange={() => completarTask(t.id, t.done)}
                  className="w-5 h-5 cursor-pointer accent-blue-600"
                />
                <span className={`text-lg transition-all ${t.done ? 'line-through text-gray-400' : 'text-gray-800'}`}>
                  {t.title}
                </span>
              </div>
              <button 
                onClick={() => deletarTask(t.id)} 
                className="p-2.5 bg-red-100 text-red-600 rounded-full hover:bg-red-200 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
        <h2 className="text-xl font-bold mb-4">Minhas Notas</h2>
        
        <div className="flex flex-col gap-3 mb-8 bg-gray-50 p-4 rounded-lg border border-gray-100">
          <input 
            value={noteTitle} 
            onChange={(e) => setNoteTitle(e.target.value)} 
            placeholder="Título da nota"
            className="p-3 rounded border border-gray-300 focus:outline-none focus:border-purple-500 focus:ring-1 transition font-bold"
          />
          <textarea 
            value={noteContent} 
            onChange={(e) => setNoteContent(e.target.value)} 
            placeholder="Conteúdo"
            rows={3}
            className="p-3 rounded border border-gray-300 focus:outline-none focus:border-purple-500 focus:ring-1 transition resize-none"
          />
          <button onClick={addNote} className="px-6 py-3 bg-purple-600 text-white font-bold rounded hover:bg-purple-700 transition self-end">
            Salvar Nota
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {notes.map((n) => (
            <div key={n.id} className="p-4 rounded-lg border border-gray-200 bg-yellow-50 shadow-sm flex flex-col justify-between">
              {editingNoteId === n.id ? (
                <div className="flex flex-col gap-2 h-full">
                  <input 
                    value={editNoteTitle} 
                    onChange={(e) => setEditNoteTitle(e.target.value)} 
                    className="p-2 border rounded font-bold"
                  />
                  <textarea 
                    value={editNoteContent} 
                    onChange={(e) => setEditNoteContent(e.target.value)} 
                    className="p-2 border rounded flex-1 resize-none text-sm"
                    rows={4}
                  />
                  <div className="flex gap-2 justify-end mt-2">
                    <button onClick={() => setEditingNoteId(null)} className="px-3 py-1 bg-gray-300 rounded text-sm font-semibold">Cancelar</button>
                    <button onClick={() => salvarEdicao(n.id)} className="px-3 py-1 bg-green-500 text-white rounded text-sm font-semibold">Salvar</button>
                  </div>
                </div>
              ) : (
              <>
                <div>
                  <h3 className="font-bold text-lg mb-2 text-gray-800">{n.title}</h3>
                  <p className="text-gray-600 text-sm whitespace-pre-wrap">{n.content}</p>
                </div>
                <div className="flex justify-between items-center mt-4 pt-3 border-t border-yellow-200/60">
                  <span className="text-xs text-gray-400">
                    {new Date(n.created_at).toLocaleDateString('pt-BR')}
                  </span>
                  <div className="flex gap-2">
                    <button onClick={() => iniciarEdicao(n)} className="p-2 bg-blue-100 text-blue-600 rounded-full hover:bg-blue-200 transition-colors">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125" />
                      </svg>
                    </button>
                    <button onClick={() => deletarNote(n.id)} className="p-2 bg-red-100 text-red-600 rounded-full hover:bg-red-200 transition-colors">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                      </svg>
                    </button>
                  </div>
                </div>
              </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}