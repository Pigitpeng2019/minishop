<template>
  <div class="categories">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>商品分类管理</span>
          <el-button type="primary" @click="handleAdd">添加分类</el-button>
        </div>
      </template>

      <!-- 搜索栏 -->
      <div class="search-bar">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索分类名称"
          clearable
          style="width: 300px; margin-right: 10px;"
          @keyup.enter="loadCategories"
        />
        <el-select v-model="statusFilter" placeholder="状态筛选" clearable style="width: 150px; margin-right: 10px;">
          <el-option label="全部" value="" />
          <el-option label="启用" :value="1" />
          <el-option label="禁用" :value="0" />
        </el-select>
        <el-button type="primary" @click="loadCategories">搜索</el-button>
      </div>

      <el-table :data="categories" style="width: 100%" v-loading="loading" row-key="id">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column label="分类名称" width="200">
          <template #default="{ row }">
            <span v-if="row.level > 1" style="margin-right: 10px;">
              {{ '　'.repeat(row.level - 1) }}├─
            </span>
            {{ row.name }}
          </template>
        </el-table-column>
        <el-table-column label="图标" width="100">
          <template #default="{ row }">
            <el-image
              v-if="row.icon"
              :src="row.icon"
              style="width: 50px; height: 50px;"
              fit="cover"
            />
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="product_count" label="商品数量" width="100" />
        <el-table-column prop="sort_order" label="排序" width="80" />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'danger'">
              {{ row.status === 1 ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="180" />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button size="small" type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :total="total"
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        @current-change="loadCategories"
        @size-change="loadCategories"
        style="margin-top: 20px; justify-content: flex-end;"
      />
    </el-card>

    <!-- 添加/编辑对话框 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="600px">
      <el-form :model="categoryForm" :rules="formRules" ref="categoryFormRef" label-width="100px">
        <el-form-item label="分类名称" prop="name">
          <el-input v-model="categoryForm.name" placeholder="请输入分类名称" />
        </el-form-item>
        <el-form-item label="父分类" prop="parent_id">
          <el-tree-select
            v-model="categoryForm.parent_id"
            :data="categoryTree"
            :props="{ label: 'name', value: 'id', children: 'children' }"
            placeholder="选择父分类（不选则为顶级分类）"
            clearable
            check-strictly
            style="width: 100%;"
          />
        </el-form-item>
        <el-form-item label="分类图标" prop="icon">
          <el-input v-model="categoryForm.icon" placeholder="请输入图标URL" />
        </el-form-item>
        <el-form-item label="排序" prop="sort_order">
          <el-input-number v-model="categoryForm.sort_order" :min="0" style="width: 100%;" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="categoryForm.status">
            <el-radio :value="1">启用</el-radio>
            <el-radio :value="0">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmSave">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '../utils/request'

const loading = ref(false)
const categories = ref([])
const categoryTree = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const searchKeyword = ref('')
const statusFilter = ref('')
const dialogVisible = ref(false)
const dialogTitle = ref('')
const categoryFormRef = ref(null)
const categoryForm = ref({
  id: null,
  name: '',
  icon: '',
  parent_id: 0,
  sort_order: 0,
  status: 1
})

const formRules = {
  name: [
    { required: true, message: '请输入分类名称', trigger: 'blur' }
  ]
}

const loadCategories = async () => {
  loading.value = true
  try {
    const res = await request.get('/admin/categories', {
      params: {
        page: currentPage.value,
        pageSize: pageSize.value,
        keyword: searchKeyword.value,
        status: statusFilter.value
      }
    })

    if (res.success) {
      categories.value = res.data.list
      total.value = res.data.total
    } else {
      ElMessage.error(res.message || '获取分类列表失败')
    }
  } catch (error) {
    console.error('加载分类列表失败:', error)
    ElMessage.error('加载分类列表失败')
  } finally {
    loading.value = false
  }
}

const loadCategoryTree = async () => {
  try {
    const res = await request.get('/admin/categories/tree')
    if (res.success) {
      categoryTree.value = res.data
    }
  } catch (error) {
    console.error('加载分类树失败:', error)
  }
}

const handleAdd = () => {
  dialogTitle.value = '添加分类'
  categoryForm.value = {
    id: null,
    name: '',
    icon: '',
    parent_id: 0,
    sort_order: 0,
    status: 1
  }
  dialogVisible.value = true
}

const handleEdit = async (row) => {
  dialogTitle.value = '编辑分类'
  try {
    const res = await request.get(`/admin/categories/${row.id}`)
    if (res.success) {
      categoryForm.value = {
        id: res.data.id,
        name: res.data.name,
        icon: res.data.icon || '',
        parent_id: res.data.parent_id || 0,
        sort_order: res.data.sort_order || 0,
        status: res.data.status
      }
      dialogVisible.value = true
    } else {
      ElMessage.error(res.message || '获取分类详情失败')
    }
  } catch (error) {
    console.error('获取分类详情失败:', error)
    ElMessage.error('获取分类详情失败')
  }
}

const handleDelete = (row) => {
  ElMessageBox.confirm(`确定要删除分类"${row.name}"吗？`, '提示', {
    type: 'warning'
  }).then(async () => {
    try {
      const res = await request.delete(`/admin/categories/${row.id}`)
      if (res.success) {
        ElMessage.success(res.message || '删除成功')
        loadCategories()
        loadCategoryTree()
      } else {
        ElMessage.error(res.message || '删除失败')
      }
    } catch (error) {
      console.error('删除分类失败:', error)
      ElMessage.error('删除分类失败')
    }
  }).catch(() => {})
}

const confirmSave = async () => {
  if (!categoryFormRef.value) return

  try {
    await categoryFormRef.value.validate()
  } catch (error) {
    return
  }

  try {
    let res
    if (categoryForm.value.id) {
      res = await request.put(`/admin/categories/${categoryForm.value.id}`, categoryForm.value)
    } else {
      res = await request.post('/admin/categories', categoryForm.value)
    }

    if (res.success) {
      ElMessage.success(res.message || '保存成功')
      dialogVisible.value = false
      loadCategories()
      loadCategoryTree()
    } else {
      ElMessage.error(res.message || '保存失败')
    }
  } catch (error) {
    console.error('保存分类失败:', error)
    ElMessage.error('保存分类失败')
  }
}

onMounted(() => {
  loadCategories()
  loadCategoryTree()
})
</script>

<style scoped>
.categories {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.search-bar {
  margin-bottom: 20px;
  display: flex;
  align-items: center;
}

:deep(.el-pagination) {
  display: flex;
  justify-content: flex-end;
}
</style>
