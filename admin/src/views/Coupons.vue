<template>
  <div class="coupons">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>优惠券列表</span>
          <div>
            <el-button @click="loadCoupons">刷新</el-button>
            <el-button type="primary" @click="handleAdd">添加优惠券</el-button>
          </div>
        </div>
      </template>

      <el-table :data="coupons" style="width: 100%" v-loading="loading">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="优惠券名称" />
        <el-table-column label="类型" width="100">
          <template #default="{ row }">
            <el-tag :type="row.type === 0 ? 'warning' : 'success'">
              {{ row.type === 0 ? '满减券' : '无门槛券' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="优惠金额" width="120">
          <template #default="{ row }">¥{{ row.discount_amount }}</template>
        </el-table-column>
        <el-table-column v-if="hasMinAmount" prop="min_amount" label="最低消费" width="120">
          <template #default="{ row }">
            {{ row.type === 0 ? `¥${row.min_amount}` : '-' }}
          </template>
        </el-table-column>
        <el-table-column label="数量" width="150">
          <template #default="{ row }">
            {{ row.used_count }} / {{ row.total_count }}
          </template>
        </el-table-column>
        <el-table-column prop="start_time" label="开始时间" width="180" />
        <el-table-column prop="end_time" label="结束时间" width="180" />
        <el-table-column label="操作" width="150">
          <template #default="{ row }">
            <el-button size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button size="small" type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 添加/编辑优惠券对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑优惠券' : '添加优惠券'"
      width="600px"
    >
      <el-form :model="form" label-width="100px">
        <el-form-item label="优惠券名称">
          <el-input v-model="form.name" placeholder="请输入优惠券名称" />
        </el-form-item>
        <el-form-item label="类型">
          <el-radio-group v-model="form.type">
            <el-radio :value="0">满减券</el-radio>
            <el-radio :value="1">无门槛券</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="优惠金额">
          <el-input-number v-model="form.discount_amount" :min="0" :precision="2" />
        </el-form-item>
        <el-form-item label="最低消费" v-if="form.type === 0">
          <el-input-number v-model="form.min_amount" :min="0" :precision="2" />
        </el-form-item>
        <el-form-item label="发行数量">
          <el-input-number v-model="form.total_count" :min="1" />
        </el-form-item>
        <el-form-item label="开始时间">
          <el-date-picker
            v-model="form.start_time"
            type="datetime"
            placeholder="选择开始时间"
            format="YYYY-MM-DD HH:mm:ss"
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </el-form-item>
        <el-form-item label="结束时间">
          <el-date-picker
            v-model="form.end_time"
            type="datetime"
            placeholder="选择结束时间"
            format="YYYY-MM-DD HH:mm:ss"
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '../utils/request'

const loading = ref(false)
const coupons = ref([])

const dialogVisible = ref(false)
const isEdit = ref(false)
const form = ref({
  id: null,
  name: '',
  type: 0,
  discount_amount: 0,
  min_amount: 0,
  total_count: 100,
  start_time: '',
  end_time: ''
})

const hasMinAmount = computed(() => form.value.type === 0)

const loadCoupons = async () => {
  loading.value = true
  try {
    const res = await request.get('/admin/coupons')
    if (res.success) {
      coupons.value = res.data.list
    } else {
      ElMessage.error(res.message || '获取优惠券列表失败')
    }
  } catch (error) {
    console.error('加载优惠券失败:', error)
    ElMessage.error('加载优惠券失败')
  } finally {
    loading.value = false
  }
}

const handleEdit = (row) => {
  isEdit.value = true
  form.value = { ...row }
  dialogVisible.value = true
}

const handleAdd = () => {
  resetForm()
  dialogVisible.value = true
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm('确定删除该优惠券吗？', '提示', {
      type: 'warning',
      confirmButtonText: '确定',
      cancelButtonText: '取消'
    })

    const res = await request.delete(`/admin/coupons/${row.id}`)
    if (res.success) {
      ElMessage.success('删除成功')
      loadCoupons()
    } else {
      ElMessage.error(res.message || '删除失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除优惠券失败:', error)
      ElMessage.error('删除优惠券失败')
    }
  }
}

const handleSubmit = async () => {
  try {
    const apiUrl = isEdit.value ? `/admin/coupons/${form.value.id}` : '/admin/coupons'
    const method = isEdit.value ? 'put' : 'post'

    const res = await request[method](apiUrl, form.value)
    if (res.success) {
      ElMessage.success(isEdit.value ? '更新成功' : '创建成功')
      dialogVisible.value = false
      resetForm()
      loadCoupons()
    } else {
      ElMessage.error(res.message || '保存失败')
    }
  } catch (error) {
    console.error('保存优惠券失败:', error)
    ElMessage.error('保存失败')
  }
}

const resetForm = () => {
  form.value = {
    id: null,
    name: '',
    type: 0,
    discount_amount: 0,
    min_amount: 0,
    total_count: 100,
    start_time: '',
    end_time: ''
  }
  isEdit.value = false
}

onMounted(() => {
  loadCoupons()
})
</script>

<style scoped>
.coupons {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>
