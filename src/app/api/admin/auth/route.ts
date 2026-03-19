/**
 * 管理员认证 API
 * POST /api/admin/auth - 管理员登录
 * PUT /api/admin/auth - 修改密码
 */

import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminPassword, changeAdminPassword } from '@/lib/adminStore'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { password } = body
    
    if (!password) {
      return NextResponse.json(
        { success: false, error: '请输入密码' },
        { status: 400 }
      )
    }
    
    const isValid = verifyAdminPassword(password)
    
    if (!isValid) {
      return NextResponse.json(
        { success: false, error: '密码错误' },
        { status: 401 }
      )
    }
    
    return NextResponse.json({
      success: true,
      message: '登录成功',
    })
  } catch (error) {
    console.error('管理员登录失败:', error)
    return NextResponse.json(
      { success: false, error: '登录失败' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { oldPassword, newPassword } = body
    
    if (!oldPassword || !newPassword) {
      return NextResponse.json(
        { success: false, error: '请填写所有字段' },
        { status: 400 }
      )
    }
    
    const result = changeAdminPassword(oldPassword, newPassword)
    
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 }
      )
    }
    
    return NextResponse.json({
      success: true,
      message: '密码修改成功',
    })
  } catch (error) {
    console.error('修改密码失败:', error)
    return NextResponse.json(
      { success: false, error: '修改密码失败' },
      { status: 500 }
    )
  }
}