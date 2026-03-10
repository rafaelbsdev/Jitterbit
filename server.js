require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');

const app = express();
app.use(express.json());

const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/jitterbit_test';

mongoose.connect(mongoURI)
    .then(() => console.log('Conectado ao MongoDB com sucesso.'))
    .catch(err => console.error('Erro ao conectar ao MongoDB:', err));

const itemSchema = new mongoose.Schema({
    productId: { type: Number, required: true },
    quantity: { type: Number, required: true },
    price: { type: Number, required: true }
});

const orderSchema = new mongoose.Schema({
    orderId: { type: String, required: true, unique: true },
    value: { type: Number, required: true },
    creationDate: { type: Date, required: true },
    items: [itemSchema]
});

const Order = mongoose.model('Order', orderSchema);

const mapOrderData = (payload) => {
    return {
        orderId: payload.numeroPedido,
        value: payload.valorTotal,
        creationDate: new Date(payload.dataCriacao),
        items: payload.items.map(item => ({
            productId: Number(item.idItem),
            quantity: item.quantidadeItem,
            price: item.valorItem
        }))
    };
};

app.post('/order', async (req, res) => {
    try {
        const payload = req.body;

        if (!payload.numeroPedido || !payload.items) {
            return res.status(400).json({ erro: "Campos 'numeroPedido' e 'items' são obrigatórios." });
        }

        const mappedData = mapOrderData(payload);
        const newOrder = new Order(mappedData);
        await newOrder.save();

        res.status(201).json({
            mensagem: "Pedido criado com sucesso!",
            pedido: newOrder
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ erro: "Já existe um pedido com este número (orderId)." });
        }
        res.status(500).json({ erro: "Erro interno no servidor.", detalhes: error.message });
    }
});

app.get('/order/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const order = await Order.findOne({ orderId: id });

        if (!order) {
            return res.status(404).json({ erro: "Pedido não encontrado." });
        }

        res.status(200).json(order);

    } catch (error) {
        res.status(500).json({ erro: "Erro ao buscar o pedido.", detalhes: error.message });
    }
});

app.get('/order/list', async (req, res) => {
    try {
        const orders = await Order.find();
        res.status(200).json(orders);
    } catch (error) {
        res.status(500).json({ erro: "Erro ao listar pedidos.", detalhes: error.message });
    }
});

app.put('/order/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const payload = req.body;
        const mappedData = mapOrderData(payload);

        const updatedOrder = await Order.findOneAndUpdate(
            { orderId: id },
            mappedData,
            { new: true }
        );

        if (!updatedOrder) {
            return res.status(404).json({ erro: "Pedido não encontrado para atualização." });
        }

        res.status(200).json({
            mensagem: "Pedido atualizado com sucesso!",
            pedido: updatedOrder
        });

    } catch (error) {
        res.status(500).json({ erro: "Erro ao atualizar o pedido.", detalhes: error.message });
    }
});

app.delete('/order/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const deletedOrder = await Order.findOneAndDelete({ orderId: id });

        if (!deletedOrder) {
            return res.status(404).json({ erro: "Pedido não encontrado para exclusão." });
        }

        res.status(200).json({ mensagem: "Pedido deletado com sucesso!", pedidoId: id });

    } catch (error) {
        res.status(500).json({ erro: "Erro ao deletar o pedido.", detalhes: error.message });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Servidor rodando na porta ${PORT}`);
    console.log(`➡️  Criar Pedido: POST http://localhost:${PORT}/order`);
    console.log(`➡️  Buscar Pedido: GET http://localhost:${PORT}/order/:id`);
    console.log(`➡️  Listar Pedidos: GET http://localhost:${PORT}/order/list`);
});