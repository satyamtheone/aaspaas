import React from "react";
import {Image, Text, View} from "react-native";

export function BrandMark({size=28}){
  return <Image accessible={false} source={require("../../assets/brand/mark.png")} resizeMode="contain" style={{width:size,height:size}}/>;
}
export function BrandTitle({children,tintColor}){
  return <View style={{flexDirection:"row",alignItems:"center",gap:8,maxWidth:"100%"}}><BrandMark/><Text accessibilityRole="header" numberOfLines={1} style={{color:tintColor||"white",fontSize:17,fontWeight:"600",flexShrink:1}}>{children}</Text></View>;
}
export function BrandLoading(){
  return <View accessibilityLabel="Loading Nearby Aid Now" style={{flex:1,alignItems:"center",justifyContent:"center",backgroundColor:"white"}}><BrandMark size={112}/></View>;
}
