import React from 'react';
import toast, { Toaster } from 'react-hot-toast';

type Product = {
  id?: number;
  nombre: string;
  precio: string | number;
  imagen: string;
  categoria: string;
  stock: number;
};

type User = {
  id?: number;
  nombre: string;
  correo: string;
  password?: string;
  rol?: string;
};

const API_URL = 'http://localhost:3002';

export default function App() {
  const [products, setProducts] = React.useState<Product[]>([]);
  const [cart, setCart] = React.useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = React.useState('inicio');
  const [search, setSearch] = React.useState('');
  const [showCheckout, setShowCheckout] = React.useState(false);
  const [selectedProduct, setSelectedProduct] = React.useState<Product | null>(null);
  const [view, setView] = React.useState('home');

  const [showAuth, setShowAuth] = React.useState(false);
  const [isRegister, setIsRegister] = React.useState(false);
  const [currentUser, setCurrentUser] = React.useState<User | null>(null);
  const [authName, setAuthName] = React.useState('');
  const [authEmail, setAuthEmail] = React.useState('');
  const [authPassword, setAuthPassword] = React.useState('');

  const [editingProfile, setEditingProfile] = React.useState(false);
  const [paymentSuccess, setPaymentSuccess] = React.useState(false);

  const [checkoutName, setCheckoutName] = React.useState('');
  const [checkoutCard, setCheckoutCard] = React.useState('');
  const [checkoutDate, setCheckoutDate] = React.useState('');
  const [checkoutCVV, setCheckoutCVV] = React.useState('');

  const [adminProduct, setAdminProduct] = React.useState<Product>({
    nombre: '',
    precio: '',
    imagen: '',
    categoria: 'perifericos',
    stock: 1,
  });

  const isAdmin = currentUser?.rol === 'admin' || currentUser?.correo === 'admin@tiendagamer.com';

  const loadProducts = () => {
    fetch(`${API_URL}/productos`)
      .then((res) => res.json())
      .then((data) => setProducts(data))
      .catch(() => toast.error('No se pudieron cargar los productos'));
  };

  React.useEffect(() => {
    loadProducts();
    const savedUser = localStorage.getItem('gamerUser');
    if (savedUser) setCurrentUser(JSON.parse(savedUser));
  }, []);

  const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const validatePassword = (password: string) => {
    if (password.length < 8) return 'La contraseña debe tener mínimo 8 caracteres';
    if (!/[A-Z]/.test(password)) return 'La contraseña debe incluir una mayúscula';
    if (!/[0-9]/.test(password)) return 'La contraseña debe incluir un número';
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) return 'La contraseña debe incluir un carácter especial';
    return '';
  };

  const handleRegister = async () => {
    if (!authName.trim() || !authEmail.trim() || !authPassword.trim()) {
      toast.error('Completa todos los campos');
      return;
    }

    if (!isValidEmail(authEmail)) {
      toast.error('Correo inválido');
      return;
    }

    const passwordError = validatePassword(authPassword);
    if (passwordError) {
      toast.error(passwordError);
      return;
    }

    const res = await fetch(`${API_URL}/registro`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre: authName, correo: authEmail, password: authPassword }),
    });

    const data = await res.json();

    if (!data.success) {
      toast.error(data.mensaje || 'No se pudo registrar');
      return;
    }

    const newUser: User = data.usuario || {
      nombre: authName,
      correo: authEmail,
      rol: authEmail === 'admin@tiendagamer.com' ? 'admin' : 'cliente',
    };

    localStorage.setItem('gamerUser', JSON.stringify(newUser));
    setCurrentUser(newUser);
    setShowAuth(false);
    setAuthName('');
    setAuthEmail('');
    setAuthPassword('');
    toast.success('Cuenta creada correctamente');
  };

  const handleLogin = async () => {
    if (!authEmail.trim() || !authPassword.trim()) {
      toast.error('Completa correo y contraseña');
      return;
    }

    const res = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correo: authEmail, password: authPassword }),
    });

    const data = await res.json();

    if (!data.success) {
      toast.error(data.mensaje || 'Correo o contraseña incorrectos');
      return;
    }

    localStorage.setItem('gamerUser', JSON.stringify(data.usuario));
    setCurrentUser(data.usuario);
    setShowAuth(false);
    setAuthEmail('');
    setAuthPassword('');
    toast.success(`Bienvenido ${data.usuario.nombre}`);
  };

  const logout = () => {
    localStorage.removeItem('gamerUser');
    setCurrentUser(null);
    setView('home');
    toast.success('Sesión cerrada');
  };

  const saveProfile = () => {
    if (!currentUser) return;
    localStorage.setItem('gamerUser', JSON.stringify(currentUser));
    setEditingProfile(false);
    toast.success('Perfil actualizado');
  };

  const getCartQuantity = (productId?: number) => cart.filter((item) => item.id === productId).length;

  const addToCart = (product: Product) => {
    if (!currentUser) {
      toast.error('Primero inicia sesión');
      setShowAuth(true);
      return;
    }

    if (Number(product.stock) <= 0) {
      toast.error('Producto fuera de stock');
      return;
    }

    const quantityInCart = getCartQuantity(product.id);
    if (quantityInCart >= Number(product.stock)) {
      toast.error('Ya no hay más unidades disponibles');
      return;
    }

    setCart((prev) => [...prev, product]);
    toast.success('Producto agregado correctamente');
  };

  const removeFromCart = (index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
    toast.success('Producto eliminado del carrito');
  };

  const filteredProducts = products.filter((product) => {
    const categoria = (product.categoria || '').trim();
    const matchesCategory = selectedCategory === 'inicio' || categoria === selectedCategory;
    const matchesSearch = (product.nombre || '').toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const total = cart.reduce((acc, item) => acc + Number(item.precio), 0);
  const discount = cart.length >= 3 ? total * 0.15 : 0;
  const finalTotal = total - discount;

  const handlePayment = async () => {
    if (!currentUser) {
      toast.error('Inicia sesión para comprar');
      return;
    }

    if (cart.length === 0) {
      toast.error('Tu carrito está vacío');
      return;
    }

    if (!checkoutName.trim() || !checkoutCard.trim() || !checkoutDate.trim() || !checkoutCVV.trim()) {
      toast.error('Completa todos los campos de pago');
      return;
    }

    if (!/^\d{16}$/.test(checkoutCard)) {
      toast.error('Número de tarjeta inválido');
      return;
    }

    if (!/^\d{3,4}$/.test(checkoutCVV)) {
      toast.error('CVV inválido');
      return;
    }

    const items = cart.map((item) => ({ id: item.id }));

    const res = await fetch(`${API_URL}/comprar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usuario_id: currentUser.id || null, total: finalTotal, items }),
    });

    const data = await res.json();

    if (!data.success) {
      toast.error(data.mensaje || 'No se pudo completar la compra');
      return;
    }

    setPaymentSuccess(true);
    setCart([]);
    setShowCheckout(false);
    setCheckoutName('');
    setCheckoutCard('');
    setCheckoutDate('');
    setCheckoutCVV('');
    loadProducts();
  };

  const addAdminProduct = async () => {
    if (!adminProduct.nombre || !adminProduct.precio || !adminProduct.imagen || !adminProduct.categoria) {
      toast.error('Completa todos los datos del producto');
      return;
    }

    const res = await fetch(`${API_URL}/admin/producto`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(adminProduct),
    });

    const data = await res.json();

    if (!data.success) {
      toast.error(data.mensaje || 'No se pudo agregar');
      return;
    }

    toast.success('Producto agregado');
    setAdminProduct({ nombre: '', precio: '', imagen: '', categoria: 'perifericos', stock: 1 });
    loadProducts();
  };

  const deleteProduct = async (id?: number) => {
    if (!id) return;

    const res = await fetch(`${API_URL}/admin/producto/${id}`, {
      method: 'DELETE',
    });

    const data = await res.json();

    if (!data.success) {
      toast.error(data.mensaje || 'No se pudo eliminar');
      return;
    }

    toast.success('Producto eliminado');
    loadProducts();
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <Toaster position="top-right" />

      <header className="bg-zinc-950 border-b border-cyan-500 p-5 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row gap-5 justify-between items-center">
          <h1 onClick={() => setView('home')} className="text-4xl font-black text-cyan-400 cursor-pointer hover:scale-105 transition duration-300">
            🎮 TIENDA GAMER
          </h1>

          <input
            type="text"
            placeholder="Buscar productos..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-zinc-900 border border-cyan-500 rounded-2xl px-5 py-3 w-full max-w-xl"
          />

          <div className="flex flex-wrap gap-3 items-center justify-center">
            {isAdmin && (
              <button onClick={() => setView('admin')} className="bg-yellow-500 text-black px-6 py-3 rounded-2xl font-bold hover:scale-105 transition duration-300">
                ⚙️ Admin
              </button>
            )}

            <button onClick={() => setView('cart')} className="bg-purple-600 px-6 py-3 rounded-2xl font-bold hover:scale-105 transition duration-300">
              🛒 Carrito ({cart.length})
            </button>

            {!currentUser ? (
              <button onClick={() => setShowAuth(true)} className="bg-cyan-500 text-black px-6 py-3 rounded-2xl font-bold hover:scale-105 transition duration-300">
                👤 Iniciar sesión
              </button>
            ) : (
              <>
                <button onClick={() => setView('profile')} className="bg-zinc-800 px-5 py-3 rounded-2xl hover:scale-105 transition duration-300">
                  Hola, {currentUser.nombre} 👋
                </button>
                <button onClick={logout} className="bg-red-600 px-5 py-3 rounded-2xl hover:scale-105 transition duration-300">
                  Cerrar sesión
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {view === 'home' && (
        <div className="p-8">
          <div className="flex flex-wrap gap-4 mb-10">
            {[
              ['inicio', '🏠 Inicio'],
              ['perifericos', '⌨️ Periféricos'],
              ['componentes', '🖥️ Componentes'],
              ['accesorios', '🎮 Accesorios'],
            ].map(([cat, label]) => (
              <button key={cat} onClick={() => setSelectedCategory(cat)} className="bg-cyan-500/20 border border-cyan-500 px-5 py-3 rounded-2xl hover:scale-105 transition duration-300">
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredProducts.map((product) => {
              const outOfStock = Number(product.stock) <= 0;

              return (
                <div key={product.id || product.nombre} className="bg-zinc-950 border border-cyan-500 rounded-3xl p-6 hover:scale-105 transition duration-300 hover:shadow-2xl hover:shadow-cyan-500/20">
                  <div className="flex justify-center mb-5">
                    <img src={product.imagen} alt={product.nombre} className="w-44 h-44 object-contain" />
                  </div>

                  <h2 className="text-2xl font-bold mb-3">{product.nombre}</h2>

                  <p className="text-cyan-400 text-3xl font-black mb-2">${Number(product.precio).toLocaleString()}</p>

                  <p className={outOfStock ? 'text-red-400 font-bold mb-5' : 'text-green-400 font-bold mb-5'}>
                    {outOfStock ? 'Producto fuera de stock' : `Stock disponible: ${product.stock}`}
                  </p>

                  <div className="flex gap-3">
                    <button
                      disabled={outOfStock}
                      onClick={() => addToCart(product)}
                      className={`flex-1 py-3 rounded-2xl font-bold transition duration-300 ${outOfStock ? 'bg-zinc-700 cursor-not-allowed' : 'bg-purple-600 hover:scale-105'}`}
                    >
                      Añadir
                    </button>

                    <button
                      onClick={() => {
                        setSelectedProduct(product);
                        setView('product');
                      }}
                      className="flex-1 bg-cyan-500 text-black py-3 rounded-2xl font-bold hover:scale-105 transition duration-300"
                    >
                      Ver producto
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {view === 'product' && selectedProduct && (
        <div className="p-10">
          <button onClick={() => setView('home')} className="mb-6 bg-zinc-800 px-5 py-3 rounded-xl hover:scale-105 transition duration-300">
            ← Volver
          </button>

          <div className="bg-zinc-950 border border-cyan-500 rounded-3xl p-10 flex flex-col md:flex-row gap-10">
            <img src={selectedProduct.imagen} alt={selectedProduct.nombre} className="w-full md:w-96 h-96 object-contain" />

            <div className="flex-1">
              <h1 className="text-5xl font-black mb-5">{selectedProduct.nombre}</h1>
              <p className="text-cyan-400 text-4xl font-black mb-5">${Number(selectedProduct.precio).toLocaleString()}</p>
              <p className={Number(selectedProduct.stock) <= 0 ? 'text-red-400 font-bold mb-5' : 'text-green-400 font-bold mb-5'}>
                {Number(selectedProduct.stock) <= 0 ? 'Producto fuera de stock' : `Stock disponible: ${selectedProduct.stock}`}
              </p>

              <div className="bg-zinc-900 p-6 rounded-2xl mb-6">
                <h2 className="text-2xl font-bold mb-4">Descripción</h2>
                <p className="text-zinc-300">Producto gamer premium de alto rendimiento ideal para gaming, productividad y rendimiento extremo.</p>
              </div>

              <button
                disabled={Number(selectedProduct.stock) <= 0}
                onClick={() => addToCart(selectedProduct)}
                className={`px-8 py-4 rounded-2xl font-bold transition duration-300 ${Number(selectedProduct.stock) <= 0 ? 'bg-zinc-700 cursor-not-allowed' : 'bg-purple-600 hover:scale-105'}`}
              >
                Añadir al carrito
              </button>
            </div>
          </div>
        </div>
      )}

      {view === 'cart' && (
        <div className="p-10">
          <button onClick={() => setView('home')} className="mb-6 bg-zinc-800 px-5 py-3 rounded-xl hover:scale-105 transition duration-300">
            ← Volver
          </button>

          <h1 className="text-5xl font-black text-green-400 mb-8">🛒 Tu carrito</h1>

          {cart.length === 0 ? (
            <p className="text-zinc-400">No hay productos</p>
          ) : (
            <div className="space-y-5">
              {cart.map((item, index) => (
                <div key={`${item.id}-${index}`} className="bg-zinc-950 border border-green-500 rounded-3xl p-6 flex flex-col md:flex-row gap-5 justify-between items-center">
                  <div className="flex gap-5 items-center">
                    <img src={item.imagen} alt={item.nombre} className="w-24 h-24 object-contain" />
                    <div>
                      <h2 className="font-bold text-xl">{item.nombre}</h2>
                      <p className="text-green-400">${Number(item.precio).toLocaleString()}</p>
                    </div>
                  </div>

                  <button onClick={() => removeFromCart(index)} className="bg-red-600 px-5 py-3 rounded-xl hover:scale-105 transition duration-300">
                    Quitar
                  </button>
                </div>
              ))}

              <div className="bg-zinc-950 rounded-3xl p-8 border border-cyan-500">
                <h2 className="text-3xl font-black mb-5">Subtotal: ${total.toLocaleString()}</h2>

                {discount > 0 && <p className="text-yellow-400 text-xl mb-4">15% OFF aplicado (-${discount.toLocaleString()})</p>}

                <h2 className="text-4xl font-black text-green-400 mb-6">Total: ${finalTotal.toLocaleString()}</h2>

                <button onClick={() => setShowCheckout(!showCheckout)} className="w-full bg-green-500 text-black py-4 rounded-2xl font-black text-xl hover:scale-105 transition duration-300">
                  Proceder al pago
                </button>

                {showCheckout && (
                  <div className="mt-6 space-y-4">
                    <input type="text" placeholder="Nombre completo" value={checkoutName} onChange={(e) => setCheckoutName(e.target.value)} className="w-full bg-zinc-900 border border-green-500 rounded-xl p-4" />
                    <input type="text" placeholder="Número de tarjeta" value={checkoutCard} maxLength={16} onChange={(e) => setCheckoutCard(e.target.value.replace(/\D/g, ''))} className="w-full bg-zinc-900 border border-green-500 rounded-xl p-4" />

                    <div className="grid grid-cols-2 gap-4">
                      <input type="text" placeholder="MM/AA" value={checkoutDate} onChange={(e) => setCheckoutDate(e.target.value)} className="bg-zinc-900 border border-green-500 rounded-xl p-4" />
                      <input type="text" placeholder="CVV" value={checkoutCVV} maxLength={4} onChange={(e) => setCheckoutCVV(e.target.value.replace(/\D/g, ''))} className="bg-zinc-900 border border-green-500 rounded-xl p-4" />
                    </div>

                    <button onClick={handlePayment} className="w-full bg-cyan-500 text-black py-4 rounded-2xl font-black text-xl hover:scale-105 transition duration-300">
                      PAGAR ${finalTotal.toLocaleString()}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {view === 'profile' && currentUser && (
        <div className="p-10 max-w-3xl mx-auto">
          <div className="bg-zinc-950 border border-cyan-500 rounded-3xl p-10">
            <h1 className="text-5xl font-black text-cyan-400 mb-10">👤 Mi Perfil</h1>

            <div className="space-y-6">
              <input type="text" value={currentUser.nombre} disabled={!editingProfile} onChange={(e) => setCurrentUser({ ...currentUser, nombre: e.target.value })} className="w-full bg-zinc-900 border border-cyan-500 rounded-2xl p-4" />
              <input type="email" value={currentUser.correo} disabled className="w-full bg-zinc-900 border border-cyan-500 rounded-2xl p-4" />

              {!editingProfile ? (
                <button onClick={() => setEditingProfile(true)} className="w-full bg-cyan-500 text-black py-4 rounded-2xl font-black hover:scale-105 transition duration-300">
                  Editar perfil
                </button>
              ) : (
                <button onClick={saveProfile} className="w-full bg-green-500 text-black py-4 rounded-2xl font-black hover:scale-105 transition duration-300">
                  Guardar cambios
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {view === 'admin' && isAdmin && (
        <div className="p-10 max-w-6xl mx-auto">
          <button onClick={() => setView('home')} className="mb-6 bg-zinc-800 px-5 py-3 rounded-xl hover:scale-105 transition duration-300">
            ← Volver
          </button>

          <h1 className="text-5xl font-black text-yellow-400 mb-8">⚙️ Panel de administrador</h1>

          <div className="bg-zinc-950 border border-yellow-500 rounded-3xl p-8 mb-10">
            <h2 className="text-3xl font-black mb-6">Agregar producto</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input placeholder="Nombre" value={adminProduct.nombre} onChange={(e) => setAdminProduct({ ...adminProduct, nombre: e.target.value })} className="bg-zinc-900 border border-yellow-500 rounded-xl p-4" />
              <input placeholder="Precio" value={adminProduct.precio} onChange={(e) => setAdminProduct({ ...adminProduct, precio: e.target.value.replace(/\D/g, '') })} className="bg-zinc-900 border border-yellow-500 rounded-xl p-4" />
              <input placeholder="URL de imagen" value={adminProduct.imagen} onChange={(e) => setAdminProduct({ ...adminProduct, imagen: e.target.value })} className="bg-zinc-900 border border-yellow-500 rounded-xl p-4" />
              <input placeholder="Stock" type="number" min="0" value={adminProduct.stock} onChange={(e) => setAdminProduct({ ...adminProduct, stock: Number(e.target.value) })} className="bg-zinc-900 border border-yellow-500 rounded-xl p-4" />
              <select value={adminProduct.categoria} onChange={(e) => setAdminProduct({ ...adminProduct, categoria: e.target.value })} className="bg-zinc-900 border border-yellow-500 rounded-xl p-4 md:col-span-2">
                <option value="perifericos">Periféricos</option>
                <option value="componentes">Componentes</option>
                <option value="accesorios">Accesorios</option>
              </select>
            </div>

            <button onClick={addAdminProduct} className="mt-6 w-full bg-yellow-500 text-black py-4 rounded-2xl font-black text-xl hover:scale-105 transition duration-300">
              Agregar producto
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {products.map((product) => (
              <div key={product.id} className="bg-zinc-950 border border-yellow-500 rounded-3xl p-6">
                <img src={product.imagen} alt={product.nombre} className="w-full h-44 object-contain mb-4" />
                <h2 className="text-xl font-bold">{product.nombre}</h2>
                <p className="text-cyan-400 font-black">${Number(product.precio).toLocaleString()}</p>
                <p className="text-green-400 mb-4">Stock: {product.stock}</p>
                <button onClick={() => deleteProduct(product.id)} className="w-full bg-red-600 py-3 rounded-xl font-bold hover:scale-105 transition duration-300">
                  Eliminar
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {showAuth && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-6">
          <div className="bg-zinc-950 border border-cyan-500 rounded-3xl p-10 w-full max-w-md">
            <h1 className="text-4xl font-black text-cyan-400 mb-8 text-center">{isRegister ? 'Crear cuenta' : 'Iniciar sesión'}</h1>

            <div className="space-y-5">
              {isRegister && <input type="text" placeholder="Nombre" value={authName} onChange={(e) => setAuthName(e.target.value)} className="w-full bg-zinc-900 border border-cyan-500 rounded-2xl p-4" />}

              <input type="email" placeholder="Correo" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} className="w-full bg-zinc-900 border border-cyan-500 rounded-2xl p-4" />
              <input type="password" placeholder="Contraseña" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} className="w-full bg-zinc-900 border border-cyan-500 rounded-2xl p-4" />

              {isRegister && <p className="text-sm text-zinc-400">La contraseña debe tener mínimo 8 caracteres, una mayúscula, un número y un carácter especial.</p>}

              {!isRegister ? (
                <button onClick={handleLogin} className="w-full bg-cyan-500 text-black py-4 rounded-2xl font-black text-xl hover:scale-105 transition duration-300">
                  Ingresar
                </button>
              ) : (
                <button onClick={handleRegister} className="w-full bg-green-500 text-black py-4 rounded-2xl font-black text-xl hover:scale-105 transition duration-300">
                  Crear cuenta
                </button>
              )}

              <button onClick={() => setIsRegister(!isRegister)} className="w-full bg-zinc-800 py-4 rounded-2xl font-bold hover:scale-105 transition duration-300">
                {isRegister ? 'Ya tengo cuenta' : 'Crear cuenta'}
              </button>

              <button onClick={() => setShowAuth(false)} className="w-full bg-red-600 py-4 rounded-2xl font-bold hover:scale-105 transition duration-300">
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {paymentSuccess && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-6">
          <div className="bg-zinc-950 border border-cyan-500 rounded-3xl p-10 max-w-md w-full text-center">
            <div className="text-7xl mb-6">✅</div>
            <h1 className="text-4xl font-black text-green-400 mb-5">Pago realizado correctamente</h1>
            <p className="text-zinc-300 text-lg mb-8">
              Gracias por tu compra en
              <br />
              <span className="text-cyan-400 font-bold">TIENDA GAMER</span>
              <br />
              <br />
              Tu pedido llegará pronto 🚀
            </p>
            <button
              onClick={() => {
                setPaymentSuccess(false);
                setView('home');
              }}
              className="w-full bg-cyan-500 text-black py-4 rounded-2xl font-black text-xl hover:scale-105 transition duration-300"
            >
              Seguir comprando
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
