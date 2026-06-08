import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, onValue, update, push, remove } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

const firebaseConfig = {
    databaseURL: "https://ecommerce-75f17-default-rtdb.firebaseio.com/"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

let localOrders = {};
let localProducts = {};
let editProductId = null; 

// ==========================================
// ১. প্রোডাক্ট ম্যানেজমেন্ট লজিক
// ==========================================

// রিয়েল-টাইমে ডাটাবেজ থেকে প্রোডাক্ট লোড করা
onValue(ref(db, 'products'), (snapshot) => {
    localProducts = snapshot.val() || {};
    renderAdminProducts();
});

const imageInput = document.getElementById('p-image');
const imgPreviewContainer = document.getElementById('img-preview-container');
const imgPreview = document.getElementById('img-preview');
const formSubmitBtn = document.querySelector('#product-form button[type="submit"]');
let base64Image = "";

// ইমেজকে Base64 ফরম্যাটে কনভার্ট করার ইভেন্ট
imageInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(event) {
            base64Image = event.target.result;
            imgPreview.src = base64Image;
            imgPreviewContainer.classList.remove('hidden');
        };
        reader.readAsDataURL(file);
    }
});

// ফর্ম সাবমিট (অ্যাড অথবা আপডেট প্রোডাক্ট)
document.getElementById('product-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const pName = document.getElementById('p-name').value;
    const pCategory = document.getElementById('p-category').value;
    const pPrice = Number(document.getElementById('p-price').value);
    const pDiscount = Number(document.getElementById('p-discount').value) || 0; // ডিসকাউন্ট ভ্যালু রিড
    const pDesc = document.getElementById('p-desc').value;

    const productData = {
        name: pName,
        category: pCategory,
        price: pPrice,
        discount: pDiscount, // ডাটাবেজে স্টোর হচ্ছে
        description: pDesc
    };

    if (base64Image) {
        productData.image = base64Image;
    }

    if (editProductId) {
        // আপডেট মোড
        update(ref(db, `products/${editProductId}`), productData).then(() => {
            alert("Product Updated Successfully!");
            resetProductForm();
        });
    } else {
        // নতুন প্রোডাক্ট যোগ করা
        if (!base64Image) {
            alert("অনুগ্রহ করে একটি প্রোডাক্ট ইমেজ আপলোড করুন!");
            return;
        }
        push(ref(db, 'products'), productData).then(() => {
            alert("Product Added Successfully!");
            resetProductForm();
        });
    }
});

// ফর্ম রিসেট করা
function resetProductForm() {
    document.getElementById('product-form').reset();
    imgPreviewContainer.classList.add('hidden');
    base64Image = "";
    editProductId = null;
    if (formSubmitBtn) formSubmitBtn.innerText = "Add Product";
    document.getElementById('form-title').innerText = "Add New Product";
}

// অ্যাডমিন প্যানেলে ইনভেন্টরি প্রোডাক্ট টেবিল রেন্ডারিং
function renderAdminProducts() {
    const tables = {
        "Nail Tools": document.getElementById('tools-table-body'),
        "Nail Products": document.getElementById('products-table-body'),
        "Just Nail": document.getElementById('justnail-table-body'),
        "Nail Brush": document.getElementById('brush-table-body') 
    };

    Object.values(tables).forEach(t => { if(t) t.innerHTML = ''; });

    Object.keys(localProducts).forEach((key) => {
        const p = localProducts[key];
        const targetTable = tables[p.category];

        if (targetTable) {
            const discountPercent = p.discount || 0;
            // ডিসকাউন্টেড প্রাইস ক্যালকুলেশন
            const finalPrice = discountPercent > 0 ? Math.round(p.price - (p.price * discountPercent / 100)) : p.price;

            const tr = document.createElement('tr');
            tr.className = "border-b text-sm hover:bg-gray-50 flex items-center justify-between p-2 w-full";
            tr.innerHTML = `
                <div class="flex items-center gap-3 flex-1">
                    <img src="${p.image || ''}" class="w-12 h-12 object-cover rounded">
                    <div>
                        <p class="font-bold text-gray-800">${p.name}</p>
                        <p class="text-xs text-gray-400">Category: ${p.category}</p>
                    </div>
                </div>
                <div class="flex items-center gap-4">
                    <div class="text-right">
                        ${discountPercent > 0 ? `
                            <p class="text-xs text-red-500 line-through">৳${p.price}</p>
                            <p class="text-green-600 font-bold">৳${finalPrice} <span class="text-[10px] bg-green-100 px-1 rounded">${discountPercent}% OFF</span></p>
                        ` : `
                            <p class="text-indigo-600 font-bold">৳${p.price}</p>
                        `}
                    </div>
                    <div class="flex gap-1">
                        <button class="edit-p-btn bg-indigo-600 text-white px-2.5 py-1 rounded text-xs hover:bg-indigo-700 transition" data-id="${key}">Edit</button>
                        <button class="delete-p-btn bg-red-500 text-white px-2.5 py-1 rounded text-xs hover:bg-red-600 transition" data-id="${key}">Delete</button>
                    </div>
                </div>
            `;

            // এডিট বাটন ইভেন্ট লিসেনার
            tr.querySelector('.edit-p-btn').addEventListener('click', (e) => {
                const prodId = e.target.getAttribute('data-id');
                const prodData = localProducts[prodId];
                
                editProductId = prodId;
                document.getElementById('form-title').innerText = "Edit Product Details";
                document.getElementById('p-name').value = prodData.name || '';
                document.getElementById('p-category').value = prodData.category || '';
                document.getElementById('p-price').value = prodData.price || '';
                document.getElementById('p-discount').value = prodData.discount || 0;
                document.getElementById('p-desc').value = prodData.description || '';
                
                if (prodData.image) {
                    imgPreview.src = prodData.image;
                    imgPreviewContainer.classList.remove('hidden');
                    base64Image = ""; 
                }
                
                if (formSubmitBtn) formSubmitBtn.innerText = "Update Product";
                document.getElementById('product-section').scrollIntoView({ behavior: 'smooth' });
            });

            // ডিলিট বাটন ইভেন্ট লিসেনার
            tr.querySelector('.delete-p-btn').addEventListener('click', (e) => {
                const prodId = e.target.getAttribute('data-id');
                if (confirm("Are you sure you want to delete this product?")) {
                    remove(ref(db, `products/${prodId}`));
                    if (editProductId === prodId) resetProductForm();
                }
            });

            targetTable.appendChild(tr);
        }
    });
}

// ==========================================
// ২. লাইভ অর্ডার ও স্ট্যাটাস আপডেট লজিক
// ==========================================
onValue(ref(db, 'orders'), (snapshot) => {
    localOrders = snapshot.val() || {};
    renderAdminOrders();
});

function renderAdminOrders() {
    const list = document.getElementById('admin-order-list');
    if (!list) return;
    list.innerHTML = '';
    
    Object.keys(localOrders).forEach((key) => {
        const order = localOrders[key];
        
        const customerName = order.customer ? order.customer.name : 'Unknown';
        const customerPhone = order.customer ? order.customer.phone : 'N/A';
        const customerAddress = order.customer ? order.customer.address : 'No Address';

        const tr = document.createElement('tr');
        tr.className = "border-b text-xs hover:bg-gray-50";
        tr.innerHTML = `
            <td class="py-3 px-6 font-bold text-indigo-600">#${order.id || 'N/A'}</td>
            <td class="py-3 px-6">
                <span class="font-bold text-gray-800">${customerName}</span><br>
                <span class="text-gray-500">${customerPhone}</span><br>
                <span class="text-[10px] text-gray-400 block max-w-xs truncate">${customerAddress}</span>
            </td>
            <td class="py-3 px-6 font-medium text-gray-600">${order.items ? order.items.map(i => `${i.name} (x${i.qty})`).join(', ') : 'No items'}</td>
            <td class="py-3 px-6"><span class="px-2 py-1 rounded font-bold text-white bg-indigo-500 text-[10px]">${order.paymentMethod || 'COD'}</span></td>
            <td class="py-3 px-6 font-bold text-gray-900">৳${order.total || 0}</td>
            <td class="py-3 px-6 text-center">
                <select class="status-select p-1.5 border rounded-lg bg-white font-semibold text-indigo-900 focus:outline-none">
                    <option value="Pending" ${order.status === 'Pending' ? 'selected' : ''}>Pending</option>
                    <option value="Order Confirmed" ${order.status === 'Order Confirmed' ? 'selected' : ''}>Confirmed</option>
                    <option value="Order Shipped" ${order.status === 'Order Shipped' ? 'selected' : ''}>Shipped</option>
                    <option value="Order Complete" ${order.status === 'Order Complete' ? 'selected' : ''}>Complete</option>
                    <option value="Order Canceled" ${order.status === 'Order Canceled' ? 'selected' : ''}>Canceled</option>
                </select>
            </td>
        `;
        
        tr.querySelector('.status-select').addEventListener('change', (e) => {
            update(ref(db, `orders/${key}`), { status: e.target.value })
            .then(() => alert(`অর্ডার #${order.id} এর স্ট্যাটাস সফলভাবে আপডেট করা হয়েছে!`));
        });
        
        list.appendChild(tr);
    }); 
}