import test from 'node:test';
import assert from 'node:assert/strict';
import { api, ApiError } from '../js/api.js';
import { session } from '../js/session.js';

function fakeToken(role='CLIENTE', exp=Math.floor(Date.now()/1000)+900) {
  return `header.${Buffer.from(JSON.stringify({sub:'7',roles:[role],exp})).toString('base64url')}.signature`;
}
test('los 13 endpoints usan rutas, métodos y cuerpos correctos', async () => {
  const original=globalThis.fetch; const calls=[];
  globalThis.fetch=async (url,options)=>{calls.push({url,options});return new Response(JSON.stringify({ok:true}),{status:200});};
  session.start({accessToken:fakeToken()},'cliente@ejemplo.com');
  try {
    await api.auth.register({nombre:'Ana',email:'ana@ejemplo.com',password:'UnaClaveLarga!'});
    await api.auth.login({email:'ana@ejemplo.com',password:'UnaClaveLarga!'});
    await api.categories.list();await api.categories.get(2);await api.categories.create({nombre:'Categoría'});
    await api.products.list();await api.products.get(3);await api.products.byCategory(2);await api.products.create({nombre:'Producto',precio:50,categoriaId:2});
    await api.orders.list();await api.orders.mine();await api.orders.get(4);await api.orders.create([{productoId:3,cantidad:2}]);
    assert.deepEqual(calls.map(c=>[c.options.method,new URL(c.url).pathname]),[
      ['POST','/api/auth/registro'],['POST','/api/auth/login'],['GET','/api/categorias'],['GET','/api/categorias/2'],['POST','/api/categorias'],
      ['GET','/api/productos'],['GET','/api/productos/3'],['GET','/api/productos/categoria/2'],['POST','/api/productos'],
      ['GET','/api/pedidos'],['GET','/api/pedidos/mios'],['GET','/api/pedidos/4'],['POST','/api/pedidos'],
    ]);
    assert.equal(calls[0].options.headers.Authorization,undefined);
    assert.equal(calls[1].options.headers.Authorization,undefined);
    assert.match(calls[2].options.headers.Authorization,/^Bearer /);
    assert.equal(calls[2].options.headers['Content-Type'],undefined);
    assert.equal(calls[2].options.credentials,'omit');
    assert.deepEqual(JSON.parse(calls.at(-1).options.body),{detalles:[{productoId:3,cantidad:2}]});
  } finally {globalThis.fetch=original;session.end();}
});
test('401 protegido elimina la sesión y devuelve error controlado', async()=>{
  const original=globalThis.fetch;session.start({accessToken:fakeToken()},'cliente@ejemplo.com');
  globalThis.fetch=async()=>new Response('',{status:401});
  try {await assert.rejects(api.products.list(),e=>e instanceof ApiError&&e.status===401);assert.equal(session.get(),null);}
  finally{globalThis.fetch=original;session.end();}
});
test('403 no cierra una sesión válida',async()=>{
  const original=globalThis.fetch;session.start({accessToken:fakeToken()},'cliente@ejemplo.com');
  globalThis.fetch=async()=>new Response('',{status:403});
  try{await assert.rejects(api.orders.list(),e=>e.status===403);assert.ok(session.get());}
  finally{globalThis.fetch=original;session.end();}
});
test('expiración, rutas inválidas y mensajes de ProblemDetail',async()=>{
  assert.throws(()=>session.start({accessToken:fakeToken('CLIENTE',1)},'a@b.com'),/vencido/);
  assert.throws(()=>api.products.get('../'),/entero positivo/);
  const original=globalThis.fetch;
  globalThis.fetch=async()=>new Response(JSON.stringify({detail:'El producto está repetido'}),{status:400});
  try{await assert.rejects(api.orders.create([]),/El producto está repetido/);}
  finally{globalThis.fetch=original;session.end();}
});
