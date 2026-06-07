import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, onValue, update, push, remove } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

const firebaseConfig = {
    databaseURL: "https://ecommerce-75f17-default-rtdb.firebaseio.com/"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

let localOrders = {};
let localProducts = {};
let editProductId = null; // কোন প্রোডাক্টটি এডিট হচ্ছে তা ট্র্যাক করার জন্য ভেরিয়েবল

// ==========================================
// ১. প্রোডাক্ট ম্যানেজমেন্ট লজিক
// ==========================================

// ডাটাবেজ থেকে রিয়েল-টাইমে প্রোডাক্ট ডাটা আনা
onValue(ref(db, 'products'), (snapshot) => {
    localProducts = snapshot.val() || {};
    renderAdminProducts();
});

const imageInput = document.getElementById('p-image');
const imgPreviewContainer = document.getElementById('img-preview-container');
const imgPreview = document.getElementById('img-preview');
const formSubmitBtn = document.querySelector('#product-form button[type="submit"]');
let base64Image = "";

// ইমেজ আপলোড ও প্রিভিউ হ্যান্ডলার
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

// প্রোডাক্ট ফর্ম সাবমিট (অ্যাড এবং এডিট/আপডেট উভয় কাজের জন্য)
document.getElementById('product-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const pName = document.getElementById('p-name').value;
    const pCategory = document.getElementById('p-category').value;
    const pPrice = document.getElementById('p-price').value;
    const pDesc = document.getElementById('p-desc').value;

    const productData = {
        name: pName,
        category: pCategory,
        price: pPrice,
        description: pDesc
    };

    // যদি নতুন ইমেজ সিলেক্ট করা থাকে তবেই তা অবজেক্টে যুক্ত হবে
    if (base64Image) {
        productData.image = base64Image;
    }

    if (editProductId) {
        // --- প্রোডাক্ট আপডেট/এডিট লজিক ---
        update(ref(db, `products/${editProductId}`), productData).then(() => {
            alert("Product Updated Successfully!");
            resetProductForm();
        });
    } else {
        // --- নতুন প্রোডাক্ট তৈরি করার লজিক ---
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

// ফর্ম রিসেট করার ফাংশন (এডিট মোড থেকে নরমাল মোডে ফেরার জন্য)
function resetProductForm() {
    document.getElementById('product-form').reset();
    imgPreviewContainer.classList.add('hidden');
    base64Image = "";
    editProductId = null;
    if (formSubmitBtn) formSubmitBtn.innerText = "Add Product";
}

// অ্যাডমিন প্যানেলে প্রোডাক্ট টেবিল রেন্ডার করা
function renderAdminProducts() {
    const tables = {
        "Nail Tools": document.getElementById('tools-table-body'),
        "Nail Products": document.getElementById('products-table-body'),
        "Just Nail": document.getElementById('justnail-table-body'),
        "Nail Brush": document.getElementById('brush-table-body') 
    };

    // সব টেবিল প্রথমে খালি করা
    Object.values(tables).forEach(t => { if(t) t.innerHTML = ''; });

    // ডাটা লুপ করে স্ব-স্ব ক্যাটাগরির টেবিলে ডাটা পুশ করা
    Object.keys(localProducts).forEach((key) => {
        const p = localProducts[key];
        const targetTable = tables[p.category];

        if (targetTable) {
            const tr = document.createElement('tr');
            tr.className = "border-b text-sm hover:bg-gray-50 flex items-center justify-between p-2";
            tr.innerHTML = `
                <td class="p-2 w-16"><img src="${p.image || ''}" class="w-12 h-12 object-cover rounded"></td>
                <td class="p-2 flex-1 font-bold text-gray-800">${p.name}</td>
                <td class="p-2 text-indigo-600 font-bold">৳${p.price}</td>
                <td class="p-2 flex gap-1">
                    <button class="edit-p-btn bg-indigo-600 text-white px-2 py-1 rounded text-xs hover:bg-indigo-700 transition" data-id="${key}">Edit</button>
                    <button class="delete-p-btn bg-red-500 text-white px-2 py-1 rounded text-xs hover:bg-red-600 transition" data-id="${key}">Delete</button>
                </td>
            `;

            // এডিট বাটন ক্লিক ইভেন্ট
            tr.querySelector('.edit-p-btn').addEventListener('click', (e) => {
                const prodId = e.target.getAttribute('data-id');
                const prodData = localProducts[prodId];
                
                editProductId = prodId; // গ্লোবাল আইডিতে সেট করা হলো
                
                // ফর্মে পুরাতন ডাটাগুলো লোড করা
                document.getElementById('p-name').value = prodData.name || '';
                document.getElementById('p-category').value = prodData.category || '';
                document.getElementById('p-price').value = prodData.price || '';
                document.getElementById('p-desc').value = prodData.description || '';
                
                if (prodData.image) {
                    imgPreview.src = prodData.image;
                    imgPreviewContainer.classList.remove('hidden');
                    base64Image = ""; // যতক্ষণ না নতুন ইমেজ সিলেক্ট করা হচ্ছে পুরাতন ইমেজটাই থাকবে
                }
                
                if (formSubmitBtn) formSubmitBtn.innerText = "Update Product";
                // স্ক্রল করে ফর্মের কাছে নিয়ে যাওয়ার জন্য (ইউজার ফ্রেন্ডলি করার উদ্দেশ্যে)
                document.getElementById('product-form').scrollIntoView({ behavior: 'smooth' });
            });

            // ডিলিট বাটন ক্লিক ইভেন্ট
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

// ডাটাবেজ থেকে রিয়েল-টাইমে অর্ডার ডাটা আনা
onValue(ref(db, 'orders'), (snapshot) => {
    localOrders = snapshot.val() || {};
    renderAdminOrders();
});

// অর্ডার টেবিল রেন্ডার করা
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
        
        // স্ট্যাটাস ড্রপডাউন চেঞ্জ ইভেন্ট
        tr.querySelector('.status-select').addEventListener('change', (e) => {
            update(ref(db, `orders/${key}`), { status: e.target.value })
            .then(() => alert(`অর্ডার #${order.id} এর স্ট্যাটাস সফলভাবে আপডেট করা হয়েছে!`));
        });
        
        list.appendChild(tr);
    }); 
}