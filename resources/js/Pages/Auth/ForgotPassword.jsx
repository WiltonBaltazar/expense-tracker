import GuestLayout from '@/Layouts/GuestLayout';
import { Head, useForm } from '@inertiajs/react';

const inputCls = 'w-full px-3.5 py-2.5 rounded-lg bg-gray-50 border border-black/10 text-gray-900 text-[14px] outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-500/20 focus:bg-white transition-colors placeholder:text-gray-400';

export default function ForgotPassword({ status }) {
    const { data, setData, post, processing, errors } = useForm({ email: '' });

    const submit = (e) => {
        e.preventDefault();
        post(route('password.email'));
    };

    return (
        <GuestLayout>
            <Head title="Recuperar Senha" />

            <h2 className="text-[1.6rem] font-bold text-gray-900 leading-tight mb-1">Esqueceu a senha?</h2>
            <p className="text-[14px] text-gray-500 leading-relaxed mb-7">
                Escreva o seu email e enviamos um link para escolher outra senha.
            </p>

            {status && (
                <div className="mb-5 px-3.5 py-2.5 rounded-lg bg-[#00B679]/8 border border-[#00B679]/20 text-[13px] text-brand-800">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="space-y-5">
                <div>
                    <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">Email</label>
                    <input type="email" value={data.email} onChange={e => setData('email', e.target.value)}
                        className={inputCls} autoFocus placeholder="nome@email.com" />
                    {errors.email && <p className="text-[12px] text-red-500 mt-1">{errors.email}</p>}
                </div>

                <button type="submit" disabled={processing}
                    className="w-full py-3 rounded-lg bg-brand-800 text-white font-semibold text-[15px] border-none cursor-pointer transition-colors hover:bg-brand-900 active:bg-brand-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50 disabled:cursor-not-allowed">
                    {processing ? 'A enviar...' : 'Enviar link de recuperação'}
                </button>
            </form>
        </GuestLayout>
    );
}
